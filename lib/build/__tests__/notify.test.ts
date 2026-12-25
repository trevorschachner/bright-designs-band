import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import type { PGlite } from '@electric-sql/pglite'
import { seed } from '@/lib/services/__tests__/search-db'
import { createRequestsDb } from './requests-db'

/**
 * What follows a stored build: who is emailed what, that a draft stays
 * between us and the director, and that a mail outage is recorded, not thrown.
 */

const state = vi.hoisted(() => ({
  db: null as unknown,
  sent: [] as { to: string | string[]; subject: string; html: string; text: string; replyTo?: string }[],
  failTo: null as string | null,
  attio: [] as string[],
}))

vi.mock('@/lib/database', () => ({
  db: new Proxy({}, { get: (_t, prop) => (state.db as Record<string | symbol, unknown>)[prop] }),
}))
vi.mock('@/lib/turnstile', () => ({ verifyTurnstile: vi.fn(async () => true) }))
vi.mock('@/lib/observability/report-error', () => ({ reportError: vi.fn(async () => {}) }))
const trackServerEvent = vi.hoisted(() => vi.fn(async () => {}))
vi.mock('@/lib/observability/events', () => ({ trackServerEvent }))
vi.mock('@/lib/email/recipients', () => ({ TEAM_REPLY_ADDRESS: 'team@brightdesigns.band', getAdminRecipients: () => ['team@brightdesigns.band'] }))
vi.mock('@/lib/email/service', () => ({
  sendEmail: vi.fn(async (payload: (typeof state.sent)[number]) => {
    state.sent.push(payload)
    const to = Array.isArray(payload.to) ? payload.to.join(',') : payload.to
    return state.failTo && to.includes(state.failTo) ? { success: false, error: 'mailbox on fire' } : { success: true }
  }),
}))
vi.mock('../attio-sync', () => ({
  syncRequestToAttio: vi.fn(async (request: { id: string }) => {
    state.attio.push(request.id)
    return { status: 'skipped', reason: 'test' }
  }),
}))

import { notifyShowRequest } from '../notify'
import { storeShowRequest, type StoredRequest } from '../requests'

let client: PGlite
let ip = 0

const FREE_TEXT = ['Cut it to ninety seconds', 'Clair de Lune', 'We march 96 and need it easy', 'Riverside High School']

const input = (draftToken: string | null = null) => ({
  lines: [
    { kind: 'arrangement' as const, arrangementId: 1, fromShowId: null, changes: [{ kind: 'length' as const, note: FREE_TEXT[0] }] },
    { kind: 'new_custom' as const, songTitle: FREE_TEXT[1], artist: 'Debussy', link: '', notes: '', role: null },
  ],
  plan: {
    name: 'Dana Director',
    email: 'dana@school.example',
    directorRole: '',
    school: FREE_TEXT[3],
    season: '2027',
    bandSize: { winds: null, battery: null, frontEnsemble: null, guard: null },
    level: null,
    services: [],
    targetRuntime: '',
    deadline: '',
    notes: FREE_TEXT[2],
  },
  draftToken,
  attribution: undefined,
  turnstileToken: 't',
})

async function store(mode: 'submit' | 'draft', draftToken: string | null = null): Promise<StoredRequest> {
  const result = await storeShowRequest(mode, input(draftToken), { ip: `10.2.0.${++ip}` })
  if (!result.ok) throw new Error(result.error)
  return result.data
}

const emailError = async (id: string) =>
  (await client.query<{ email_error: string | null }>('select email_error from show_requests where id = $1', [id])).rows[0].email_error

beforeAll(async () => {
  vi.stubEnv('NEXT_PUBLIC_SITE_URL', 'https://brightdesigns.band')
  const created = await createRequestsDb()
  client = created.client
  state.db = created.db
  await seed(client, { shows: [{ id: 5, title: 'Gold Rush' }], arrangements: [{ id: 1, title: 'El Dorado', showId: 5 }] })
})

beforeEach(async () => {
  state.sent = []
  state.failTo = null
  state.attio = []
  trackServerEvent.mockClear()
  await client.query('delete from show_requests')
})

describe('notifyShowRequest', () => {
  it('a sent build emails the team everything and the director only our titles and the link', async () => {
    const stored = await store('submit')
    await notifyShowRequest(stored)

    expect(state.sent).toHaveLength(2)
    const [team, director] = state.sent
    expect(team.to).toEqual(['team@brightdesigns.band'])
    expect(team.replyTo).toBe('dana@school.example')
    expect(team.subject).toContain('Dana Director')
    for (const text of FREE_TEXT) expect(team.text).toContain(text)
    expect(team.text).toContain(`/admin/requests/${stored.requestId}`)
    expect(team.text).not.toContain(stored.token)

    expect(director.to).toBe('dana@school.example')
    expect(director.replyTo).toBe('team@brightdesigns.band')
    expect(director.text).toContain(`https://brightdesigns.band/my-show/${stored.token}`)
    expect(director.text).toContain('El Dorado')
    for (const text of FREE_TEXT) {
      expect(director.text).not.toContain(text)
      expect(director.html).not.toContain(text)
      expect(director.subject).not.toContain(text)
    }

    expect(state.attio).toEqual([stored.requestId])
    expect(await emailError(stored.requestId)).toBeNull()
    expect(trackServerEvent).toHaveBeenCalledWith('show_request.submitted', {
      requestId: stored.requestId, lines: 2, newCustom: 1, changes: 1, fromDraft: false,
    })
  })

  it('a draft emails the director once, and the team and Attio never hear of it', async () => {
    const first = await store('draft')
    await notifyShowRequest(first)
    expect(state.sent.map((m) => m.to)).toEqual(['dana@school.example'])
    expect(state.sent[0].text).toContain(first.token)
    expect(state.attio).toEqual([])

    const again = await store('draft', first.token)
    expect(again).toMatchObject({ requestId: first.requestId, created: false })
    await notifyShowRequest(again)
    expect(state.sent).toHaveLength(1)
  })

  it('sending a saved draft notifies as a send and says it came from a draft', async () => {
    const draft = await store('draft')
    const sent = await store('submit', draft.token)
    await notifyShowRequest(sent)
    expect(state.sent).toHaveLength(2)
    expect(trackServerEvent).toHaveBeenCalledWith('show_request.submitted', expect.objectContaining({ fromDraft: true }))
  })

  it('a mail outage is recorded on the request and does not throw', async () => {
    state.failTo = 'dana@school.example'
    const stored = await store('submit')
    await expect(notifyShowRequest(stored)).resolves.toBeUndefined()
    expect(await emailError(stored.requestId)).toBe('director: mailbox on fire')
    expect(state.attio).toEqual([stored.requestId])
  })
})
