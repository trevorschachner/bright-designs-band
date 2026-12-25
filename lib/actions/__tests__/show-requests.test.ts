import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import type { PGlite } from '@electric-sql/pglite'
import { seed } from '@/lib/services/__tests__/search-db'
import { createRequestsDb } from '@/lib/build/__tests__/requests-db'

/**
 * The team's side of a show request against a real Postgres (pglite): the
 * guarded writes, the two reads (director's and team's) and the list.
 */

const state = vi.hoisted(() => ({
  db: null as unknown,
  email: 'editor@example.com' as string | null,
  attio: [] as string[],
}))

vi.mock('@/lib/utils/supabase/server', () => ({
  createClient: async () => ({
    auth: { getUser: async () => ({ data: { user: state.email ? { email: state.email } : null }, error: null }) },
  }),
}))
vi.mock('@/lib/auth/roles', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/lib/auth/roles')>()),
  getUserRole: async (email: string | null | undefined) => (email === 'editor@example.com' ? 'editor' : null),
}))
vi.mock('@/lib/database', () => ({
  db: new Proxy({}, { get: (_t, prop) => (state.db as Record<string | symbol, unknown>)[prop] }),
}))
vi.mock('@/lib/turnstile', () => ({ verifyTurnstile: vi.fn(async () => true) }))
vi.mock('@/lib/observability/report-error', () => ({ reportError: vi.fn(async () => {}) }))
const trackServerEvent = vi.hoisted(() => vi.fn(async () => {}))
vi.mock('@/lib/observability/events', () => ({ trackServerEvent }))
vi.mock('@/lib/build/attio-sync', () => ({
  syncRequestToAttio: vi.fn(async (request: { id: string }) => {
    state.attio.push(request.id)
    return { status: 'skipped', reason: 'test' }
  }),
}))

import { retryAttioSync, updateRequestItem, updateRequestStatus } from '@/lib/actions/show-requests'
import { storeShowRequest } from '@/lib/build/requests'
import { getRequestByToken, getRequestForAdmin, getRequestsPage } from '@/lib/services/show-requests'

let client: PGlite
let ip = 0

const plan = {
  name: 'Dana Director',
  email: 'dana@school.example',
  directorRole: '',
  school: 'Riverside High School',
  season: '2027',
  bandSize: { winds: null, battery: null, frontEnsemble: null, guard: null },
  level: null,
  services: [],
  targetRuntime: '',
  deadline: '',
  notes: '',
}

async function stored(mode: 'submit' | 'draft' = 'submit') {
  const result = await storeShowRequest(
    mode,
    {
      lines: [
        { kind: 'arrangement', arrangementId: 1, fromShowId: null, changes: [{ kind: 'length', note: 'Cut it' }] },
        { kind: 'new_custom', songTitle: 'Clair de Lune', artist: 'Debussy', link: '', notes: '', role: 'Ballad' },
      ],
      plan,
      draftToken: null,
      attribution: undefined,
      turnstileToken: 't',
    },
    { ip: `10.1.0.${++ip}` }
  )
  if (!result.ok) throw new Error(`could not store: ${result.error}`)
  const request = (await getRequestForAdmin(result.data.requestId))!
  return { token: result.data.token, request }
}

beforeAll(async () => {
  const created = await createRequestsDb()
  client = created.client
  state.db = created.db
  await seed(client, { shows: [{ id: 5, title: 'Gold Rush' }], arrangements: [{ id: 1, title: 'El Dorado', showId: 5 }] })
})

beforeEach(async () => {
  state.email = 'editor@example.com'
  state.attio = []
  trackServerEvent.mockClear()
  await client.query('delete from show_requests')
  await client.query('delete from rate_limits').catch(() => {})
})

describe('updateRequestItem', () => {
  it('saves the answer and both notes; the director sees the status and their note, never the internal one', async () => {
    const { token, request } = await stored()
    const line = request.lines[0]
    const result = await updateRequestItem({
      requestId: request.id,
      itemId: line.id,
      lineStatus: 'needs_quote',
      clientNote: '  We can cut it.  ',
      internalNote: 'Quote 2 hours',
      updatedAt: request.updatedAt,
    })
    expect(result).toMatchObject({ ok: true, data: { lineStatus: 'needs_quote', clientNote: 'We can cut it.', internalNote: 'Quote 2 hours' } })
    if (!result.ok) return
    expect(result.data.updatedAt).not.toBe(request.updatedAt)

    const director = (await getRequestByToken(token))!
    expect(director.lines[0]).toMatchObject({ lineStatus: 'needs_quote', clientNote: 'We can cut it.' })
    expect(JSON.stringify(director)).not.toContain('Quote 2 hours')
    expect(JSON.stringify(director)).not.toContain('attio')
    expect(trackServerEvent).toHaveBeenCalledWith('show_request.updated', { requestId: request.id, field: 'line' }, 'editor@example.com')
  })

  it('refuses a save made against an older copy, and a line from another request', async () => {
    const { request } = await stored()
    const [first, second] = request.lines
    const save = (itemId: number, updatedAt: string, requestId = request.id) =>
      updateRequestItem({ requestId, itemId, lineStatus: 'accepted', clientNote: '', internalNote: '', updatedAt })

    expect((await save(first.id, request.updatedAt)).ok).toBe(true)
    expect(await save(second.id, request.updatedAt)).toMatchObject({ ok: false, error: 'stale' })

    const other = await stored()
    expect(await save(first.id, other.request.updatedAt, other.request.id)).toMatchObject({ ok: false, error: 'not_found' })
    const untouched = (await getRequestForAdmin(other.request.id))!
    expect(untouched.updatedAt).toBe(other.request.updatedAt)
  })

  it('is forbidden without a role and invalid with an unknown status or extra key', async () => {
    const { request } = await stored()
    const base = { requestId: request.id, itemId: request.lines[0].id, lineStatus: 'accepted' as const, clientNote: '', internalNote: '', updatedAt: request.updatedAt }
    state.email = 'someone@example.com'
    expect(await updateRequestItem(base)).toMatchObject({ ok: false, error: 'forbidden' })
    state.email = 'editor@example.com'
    expect(await updateRequestItem({ ...base, lineStatus: 'done' as never })).toMatchObject({ ok: false, error: 'invalid' })
    expect(await updateRequestItem({ ...base, arrangementId: 9 } as never)).toMatchObject({ ok: false, error: 'invalid' })
  })
})

describe('updateRequestStatus', () => {
  it('moves a request along; archiving turns the director’s link off', async () => {
    const { token, request } = await stored()
    const quoted = await updateRequestStatus({ id: request.id, status: 'quoted', updatedAt: request.updatedAt })
    expect(quoted).toMatchObject({ ok: true, data: { status: 'quoted' } })
    if (!quoted.ok) return
    expect((await getRequestByToken(token))?.status).toBe('quoted')

    expect(await updateRequestStatus({ id: request.id, status: 'archived', updatedAt: request.updatedAt })).toMatchObject({ ok: false, error: 'stale' })
    expect((await updateRequestStatus({ id: request.id, status: 'archived', updatedAt: quoted.data.updatedAt })).ok).toBe(true)
    expect(await getRequestByToken(token)).toBeNull()
    expect((await getRequestForAdmin(request.id))?.status).toBe('archived')
  })

  it('cannot put a request back to draft, and an unknown request is not found', async () => {
    const { request } = await stored()
    expect(await updateRequestStatus({ id: request.id, status: 'draft' as never, updatedAt: request.updatedAt })).toMatchObject({ ok: false, error: 'invalid' })
    expect(
      await updateRequestStatus({ id: '11111111-1111-4111-8111-111111111111', status: 'quoted', updatedAt: request.updatedAt })
    ).toMatchObject({ ok: false, error: 'not_found' })
  })
})

describe('retryAttioSync', () => {
  it('syncs a sent request and leaves a draft alone', async () => {
    const sent = await stored()
    expect(await retryAttioSync({ id: sent.request.id })).toMatchObject({ ok: true, data: { synced: false, attioSyncError: null } })
    expect(state.attio).toEqual([sent.request.id])

    const draft = await stored('draft')
    expect((await retryAttioSync({ id: draft.request.id })).ok).toBe(true)
    expect(state.attio).toEqual([sent.request.id])

    state.email = null
    expect(await retryAttioSync({ id: sent.request.id })).toMatchObject({ ok: false, error: 'forbidden' })
  })
})

describe('reads', () => {
  it('a wrong, malformed or unknown token finds nothing', async () => {
    const { token } = await stored()
    expect(await getRequestByToken(token)).not.toBeNull()
    expect(await getRequestByToken(`${token.slice(0, -1)}${token.endsWith('A') ? 'B' : 'A'}`)).toBeNull()
    expect(await getRequestByToken('short')).toBeNull()
    expect(await getRequestForAdmin('not-a-uuid')).toBeNull()
  })

  it('the list shows sent requests by default, drafts only when asked, with counts', async () => {
    const sent = await stored()
    await stored('draft')
    const open = await getRequestsPage({ page: 1, limit: 25 })
    expect(open.total).toBe(1)
    expect(open.data[0]).toMatchObject({ id: sent.request.id, school: 'Riverside High School', lineCount: 2, newCustomCount: 1, changeCount: 1 })
    expect(open.counts).toMatchObject({ submitted: 1, draft: 1 })
    const drafts = await getRequestsPage({ page: 1, limit: 25, status: 'draft' })
    expect(drafts.data.map((row) => row.status)).toEqual(['draft'])
  })
})
