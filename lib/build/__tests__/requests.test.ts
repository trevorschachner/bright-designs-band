import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import type { PGlite } from '@electric-sql/pglite'
import { seed } from '@/lib/services/__tests__/search-db'
import { hashToken } from '../token'
import { REQUESTS_MIGRATION, REQUESTS_ROLLBACK, createRequestsDb } from './requests-db'
import { readMigration } from '@/lib/services/__tests__/search-db'

/**
 * storeShowRequest against a real Postgres (pglite): what is stored, what is
 * refused, and that only ids are trusted from the browser.
 */

const state = vi.hoisted(() => ({ db: null as unknown, turnstile: true }))

vi.mock('@/lib/database', () => ({
  db: new Proxy({}, { get: (_t, prop) => (state.db as Record<string | symbol, unknown>)[prop] }),
}))
vi.mock('@/lib/turnstile', () => ({ verifyTurnstile: vi.fn(async () => state.turnstile) }))
vi.mock('@/lib/observability/report-error', () => ({ reportError: vi.fn(async () => {}) }))

import { storeShowRequest } from '../requests'

let client: PGlite

const plan = {
  name: 'Dana Director',
  email: 'dana@school.example',
  directorRole: 'Band director',
  school: 'Riverside High School',
  season: '2027',
  bandSize: { winds: 60, battery: 12, frontEnsemble: 8, guard: 16 },
  level: '3_4' as const,
  services: ['winds', 'percussion'],
  targetRuntime: '7:30',
  deadline: '2027-05-01',
  notes: 'We march 96.',
}

const arrangement = (arrangementId: number, extra: Record<string, unknown> = {}) => ({
  kind: 'arrangement' as const,
  arrangementId,
  fromShowId: null,
  changes: [],
  ...extra,
})

const input = (overrides: Record<string, unknown> = {}) => ({
  lines: [arrangement(1)],
  plan,
  draftToken: null,
  attribution: undefined,
  turnstileToken: 'token',
  ...overrides,
})

let ipCounter = 0
const freshIp = () => `10.0.0.${++ipCounter}`

const requests = async () => (await client.query<Record<string, unknown>>('select * from show_requests order by created_at')).rows
const items = async () => (await client.query<Record<string, unknown>>('select * from show_request_items order by request_id, position')).rows

beforeAll(async () => {
  const created = await createRequestsDb()
  client = created.client
  state.db = created.db
  await seed(client, {
    shows: [
      { id: 5, title: 'Gold Rush' },
      { id: 6, title: 'Off the Rails' },
    ],
    arrangements: [
      { id: 1, title: 'El Dorado', showId: 5 },
      { id: 2, title: 'The Ecstasy of Gold', showId: 5 },
      { id: 5, title: 'Standalone Ballad' },
    ],
  })
  await client.query(`update arrangements set duration_seconds = 105, scene = 'Opener' where id = 1`)
})

beforeEach(async () => {
  state.turnstile = true
  await client.query('delete from show_requests')
})

describe('storeShowRequest', () => {
  it('stores the request and its lines, and only the hash of the token', async () => {
    const result = await storeShowRequest(
      'submit',
      input({
        lines: [
          arrangement(1, { fromShowId: 5, changes: [{ kind: 'length', note: 'Cut to 1:20' }] }),
          { kind: 'new_custom', songTitle: 'Clair de Lune', artist: 'Debussy', link: 'https://example.com/clair', notes: 'As the ballad', role: 'Ballad' },
        ],
      }),
      { ip: freshIp() }
    )
    expect(result.ok).toBe(true)
    if (!result.ok) return
    expect(result.data).toMatchObject({ status: 'submitted', created: true })
    expect(result.data.token).toMatch(/^[A-Za-z0-9_-]{43}$/)

    const [row] = await requests()
    expect(row).toMatchObject({
      status: 'submitted',
      director_name: 'Dana Director',
      director_email: 'dana@school.example',
      school: 'Riverside High School',
      season: '2027',
      level: '3_4',
      services: ['winds', 'percussion'],
      token_hash: hashToken(result.data.token),
    })
    expect(row.submitted_at).not.toBeNull()
    expect(JSON.stringify(row)).not.toContain(result.data.token)

    const lines = await items()
    expect(lines).toHaveLength(2)
    expect(lines[0]).toMatchObject({
      position: 1,
      kind: 'arrangement',
      arrangement_id: 1,
      from_show_id: 5,
      title_snapshot: 'El Dorado',
      show_title_snapshot: 'Gold Rush',
      duration_seconds_snapshot: 105,
      scene_snapshot: 'Opener',
      changes: [{ kind: 'length', note: 'Cut to 1:20' }],
      line_status: 'pending',
    })
    expect(lines[1]).toMatchObject({
      position: 2,
      kind: 'new_custom',
      arrangement_id: null,
      title_snapshot: 'Clair de Lune',
      scene_snapshot: 'Ballad',
      brief: { songTitle: 'Clair de Lune', artist: 'Debussy', link: 'https://example.com/clair', notes: 'As the ballad', role: 'Ballad' },
    })
  })

  it('snapshots titles from the catalog: a title sent by the browser is refused, not stored', async () => {
    const result = await storeShowRequest(
      'submit',
      input({ lines: [{ ...arrangement(1), title: 'Free Beats 4 U' }] }),
      { ip: freshIp() }
    )
    expect(result).toMatchObject({ ok: false, error: 'invalid' })
    expect(await requests()).toHaveLength(0)
  })

  it('rejects a bad Turnstile token before anything is stored', async () => {
    state.turnstile = false
    expect(await storeShowRequest('submit', input(), { ip: freshIp() })).toEqual({ ok: false, error: 'verification' })
    expect(await requests()).toHaveLength(0)
  })

  it('rate-limits the 6th request from one address', async () => {
    const ip = freshIp()
    for (let i = 0; i < 5; i++) expect((await storeShowRequest('submit', input(), { ip })).ok).toBe(true)
    const sixth = await storeShowRequest('submit', input(), { ip })
    expect(sixth).toMatchObject({ ok: false, error: 'rate_limited' })
    expect(await requests()).toHaveLength(5)
  })

  it('rejects an unknown arrangement id, naming the line', async () => {
    const result = await storeShowRequest('submit', input({ lines: [arrangement(1), arrangement(999)] }), { ip: freshIp() })
    expect(result).toEqual({
      ok: false,
      error: 'invalid',
      issues: [{ path: 'lines.1', message: 'This arrangement is no longer in the catalog' }],
    })
    expect(await requests()).toHaveLength(0)
  })

  it('drops a "whole show" mark for a part that is not on that show', async () => {
    // Arrangement 5 is standalone; show 5 exists. The ids must not be confused.
    const result = await storeShowRequest('submit', input({ lines: [arrangement(5, { fromShowId: 5 })] }), { ip: freshIp() })
    expect(result.ok).toBe(true)
    expect((await items())[0]).toMatchObject({ arrangement_id: 5, from_show_id: null, show_title_snapshot: null })
  })

  it('needs a name, an email and a school to send; a draft needs only the email', async () => {
    const bare = { ...plan, name: '', school: '' }
    const sent = await storeShowRequest('submit', input({ plan: bare }), { ip: freshIp() })
    expect(sent).toMatchObject({ ok: false, error: 'invalid' })
    if (!sent.ok) expect(sent.issues?.map((issue) => issue.path)).toEqual(['plan.name', 'plan.school'])

    const draft = await storeShowRequest('draft', input({ plan: bare }), { ip: freshIp() })
    expect(draft).toMatchObject({ ok: true, data: { status: 'draft', created: true } })
    expect((await requests())[0]).toMatchObject({ status: 'draft', submitted_at: null })
  })

  it('rejects the same arrangement twice, an empty build and a non-http link', async () => {
    expect(await storeShowRequest('submit', input({ lines: [arrangement(1), arrangement(1)] }), { ip: freshIp() })).toMatchObject({ error: 'invalid' })
    expect(await storeShowRequest('submit', input({ lines: [] }), { ip: freshIp() })).toMatchObject({ error: 'invalid' })
    const script = { kind: 'new_custom', songTitle: 'x', artist: '', link: 'javascript:alert(1)', notes: '', role: null }
    expect(await storeShowRequest('submit', input({ lines: [script] }), { ip: freshIp() })).toMatchObject({ error: 'invalid' })
    expect(await requests()).toHaveLength(0)
  })

  it('sending a saved draft keeps the row and the link, and replaces the lines', async () => {
    const ip = freshIp()
    const draft = await storeShowRequest('draft', input({ lines: [arrangement(1), arrangement(2)] }), { ip })
    if (!draft.ok) throw new Error('draft failed')

    const sent = await storeShowRequest('submit', input({ lines: [arrangement(2)], draftToken: draft.data.token }), { ip })
    expect(sent).toEqual({
      ok: true,
      data: { token: draft.data.token, requestId: draft.data.requestId, status: 'submitted', created: false },
    })
    const rows = await requests()
    expect(rows).toHaveLength(1)
    expect(rows[0]).toMatchObject({ status: 'submitted', token_hash: hashToken(draft.data.token) })
    expect((await items()).map((line) => line.title_snapshot)).toEqual(['The Ecstasy of Gold'])

    // Once sent, the link is no longer something the browser can write through.
    const again = await storeShowRequest('submit', input({ draftToken: draft.data.token }), { ip })
    expect(again).toEqual({ ok: false, error: 'already_sent' })
    expect(await requests()).toHaveLength(1)
  })

  it('a draft token that matches nothing starts a new request', async () => {
    const result = await storeShowRequest('draft', input({ draftToken: 'A'.repeat(43) }), { ip: freshIp() })
    expect(result).toMatchObject({ ok: true, data: { created: true } })
    if (result.ok) expect(result.data.token).not.toBe('A'.repeat(43))
  })

  it('keeps only safe attribution URLs', async () => {
    await storeShowRequest(
      'submit',
      input({ attribution: { pageUrl: '/build', referrerUrl: 'javascript:alert(1)', firstTouch: { landingUrl: 'https://x.example/a?token=1' }, posthogId: 'abc-123' } }),
      { ip: freshIp() }
    )
    expect((await requests())[0].attribution).toEqual({
      pageUrl: '/build',
      firstTouch: { landingUrl: 'https://x.example/a' },
      posthogId: 'abc-123',
    })
  })
})

describe('the show_requests migration', () => {
  it('turns on RLS with no policies (server-only tables)', async () => {
    const { rows } = await client.query<{ relname: string; relrowsecurity: boolean }>(
      `select relname, relrowsecurity from pg_class where relname in ('show_requests', 'show_request_items') order by relname`
    )
    expect(rows).toEqual([
      { relname: 'show_request_items', relrowsecurity: true },
      { relname: 'show_requests', relrowsecurity: true },
    ])
    const policies = await client.query(`select 1 from pg_policies where tablename in ('show_requests', 'show_request_items')`)
    expect(policies.rows).toHaveLength(0)
  })

  it('deleting a catalog part keeps the line and its snapshot', async () => {
    const created = await createRequestsDb()
    await seed(created.client, { arrangements: [{ id: 1, title: 'Gone Soon' }] })
    await created.client.query(`insert into show_requests (id, token_hash, director_email) values ('00000000-0000-0000-0000-000000000001', 'h', 'a@b.c')`)
    await created.client.query(
      `insert into show_request_items (request_id, position, kind, arrangement_id, title_snapshot) values ('00000000-0000-0000-0000-000000000001', 1, 'arrangement', 1, 'Gone Soon')`
    )
    await created.client.query('delete from arrangements where id = 1')
    const { rows } = await created.client.query('select arrangement_id, title_snapshot from show_request_items')
    expect(rows).toEqual([{ arrangement_id: null, title_snapshot: 'Gone Soon' }])
  })

  it('applies twice and rolls back', async () => {
    const created = await createRequestsDb()
    await created.client.exec(readMigration(REQUESTS_MIGRATION))
    await created.client.exec(readMigration(REQUESTS_ROLLBACK))
    const { rows } = await created.client.query(`select 1 from pg_class where relname in ('show_requests', 'show_request_items')`)
    expect(rows).toHaveLength(0)
  })
})
