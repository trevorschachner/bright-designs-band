import { describe, expect, it } from 'vitest'
import { buildDealType, syncShowRequestToAttio, type AttioShowRequest } from '../attio'

type Call = { method: string; path: string; body: any }

/** A fake Attio: answers by method + path, records every call. */
function fakeAttio(state: { people?: any[]; deals?: any[]; dealTypes?: string[]; fail?: string } = {}) {
  const calls: Call[] = []
  const record = (id: string, extra: Record<string, unknown> = {}) => ({
    id: { record_id: id },
    web_url: `https://app.attio.com/bright-designs/x/${id}`,
    values: {},
    ...extra,
  })
  const fetchImpl = (async (url: string, init: RequestInit) => {
    const path = url.replace('https://api.attio.com/v2', '')
    const body = init.body ? JSON.parse(String(init.body)) : undefined
    calls.push({ method: String(init.method), path, body })
    const ok = (data: unknown) => new Response(JSON.stringify({ data }), { status: 200 })
    if (state.fail && path.startsWith(state.fail)) return new Response('{"message":"nope"}', { status: 500 })
    if (path === '/objects/people/records/query') return ok(state.people ?? [])
    if (path === '/objects/companies/records/query') return ok([])
    if (path === '/objects/deals/records/query') return ok(state.deals ?? [])
    if (path === '/objects/deals/attributes/season/options') return ok([{ title: '2027', is_archived: false }])
    if (path === '/objects/deals/attributes/deal_type/options')
      return ok((state.dealTypes ?? ['Build-your-own', 'Partial custom', 'Resale']).map((title) => ({ title, is_archived: false })))
    if (path === '/objects/people/records') return ok(record('person-new'))
    if (path === '/objects/deals/records') return ok(record('deal-new'))
    if (init.method === 'PATCH' && path.startsWith('/objects/deals/records/')) return ok(record(path.split('/').pop()!))
    if (path === '/notes') return ok({ id: { note_id: 'n1' } })
    return new Response('not found', { status: 404 })
  }) as unknown as typeof fetch
  return { calls, fetchImpl, record }
}

const request: AttioShowRequest = {
  requestId: '11111111-1111-4111-8111-111111111111',
  email: 'dana@school.example',
  firstName: 'Dana',
  lastName: 'Director',
  school: 'Riverside High School',
  role: 'Band director',
  season: '2027',
  services: ['winds', 'sound-design'],
  lines: [
    { kind: 'arrangement', title: 'El Dorado', detail: 'from Gold Rush', role: 'Opener', length: '1:45', link: null, notes: null, changes: ['Shorter or longer: Cut to 1:20'] },
  ],
  bandSize: 'Winds 60',
  level: null,
  targetRuntime: '7:30',
  deadline: null,
  notes: 'We march 96.',
  siteUrl: 'https://brightdesigns.band',
}
const custom = { kind: 'new_custom' as const, title: 'Clair de Lune', detail: 'Debussy', role: 'Ballad', length: null, link: 'https://example.com/c', notes: 'Slow', changes: [] }

const deps = (fetchImpl: typeof fetch) => ({ apiKey: 'k', ownerEmail: 'owner@brightdesigns.band', fetch: fetchImpl, now: new Date('2026-12-23T12:00:00Z') })
const all = (calls: Call[], method: string, path: string) => calls.filter((c) => c.method === method && c.path === path)

describe('syncShowRequestToAttio', () => {
  it('names the deal type from the lines', () => {
    expect(buildDealType([{ kind: 'arrangement' }])).toBe('Build-your-own')
    expect(buildDealType([{ kind: 'arrangement' }, { kind: 'new_custom' }])).toBe('Partial custom')
  })

  it('creates a Lead deal with the type, season, services and source, and a note with every movement', async () => {
    const attio = fakeAttio()
    const result = await syncShowRequestToAttio({ ...request, lines: [...request.lines, custom] }, deps(attio.fetchImpl))
    expect(result).toMatchObject({ status: 'synced', personId: 'person-new', dealId: 'deal-new' })

    const [deal] = all(attio.calls, 'POST', '/objects/deals/records')
    expect(deal.body.data.values).toMatchObject({
      name: 'Riverside High School: 2027 build',
      stage: 'Lead',
      owner: 'owner@brightdesigns.band',
      source: 'Website form',
      season: '2027',
      deal_type: 'Partial custom',
      services: ['Winds', 'Sound design'],
    })
    const [note] = all(attio.calls, 'POST', '/notes')
    expect(note.body.data).toMatchObject({ parent_object: 'deals', parent_record_id: 'deal-new' })
    expect(note.body.data.content).toContain('1. El Dorado (from Gold Rush · Opener · 1:45)')
    expect(note.body.data.content).toContain('Change: Shorter or longer: Cut to 1:20')
    expect(note.body.data.content).toContain('2. NEW: Clair de Lune')
    expect(note.body.data.content).toContain('/admin/requests/11111111-1111-4111-8111-111111111111')
  })

  it('uses the open deal a person already has: sets its type, adds the note, makes no second deal', async () => {
    const base = fakeAttio()
    const attio = fakeAttio({
      people: [base.record('person-1')],
      deals: [base.record('deal-open', { values: { stage: [{ status: { title: 'Qualified' } }] } })],
    })
    const result = await syncShowRequestToAttio(request, deps(attio.fetchImpl))
    expect(result).toMatchObject({ status: 'synced', personId: 'person-1', dealId: 'deal-open' })
    expect(all(attio.calls, 'POST', '/objects/deals/records')).toHaveLength(0)
    expect(all(attio.calls, 'POST', '/objects/people/records')).toHaveLength(0)
    const [patch] = all(attio.calls, 'PATCH', '/objects/deals/records/deal-open')
    expect(patch.body.data.values).toEqual({ deal_type: 'Build-your-own' })
    expect(all(attio.calls, 'POST', '/notes')[0].body.data.parent_record_id).toBe('deal-open')
  })

  it('a closed deal does not count: a new one is made', async () => {
    const base = fakeAttio()
    const attio = fakeAttio({
      people: [base.record('person-1')],
      deals: [base.record('deal-lost', { values: { stage: [{ status: { title: 'Lost' } }] } })],
    })
    const result = await syncShowRequestToAttio(request, deps(attio.fetchImpl))
    expect(result).toMatchObject({ status: 'synced', dealId: 'deal-new' })
  })

  it('a retry with the stored deal id never looks for or makes another deal', async () => {
    const attio = fakeAttio()
    const result = await syncShowRequestToAttio(request, deps(attio.fetchImpl), { dealId: 'deal-kept' })
    expect(result).toMatchObject({ status: 'synced', dealId: 'deal-kept' })
    expect(all(attio.calls, 'POST', '/objects/deals/records')).toHaveLength(0)
    expect(all(attio.calls, 'POST', '/objects/deals/records/query')).toHaveLength(0)
    expect(all(attio.calls, 'POST', '/notes')[0].body.data.parent_record_id).toBe('deal-kept')
  })

  it('an outage after the deal exists reports failure with the ids reached', async () => {
    const attio = fakeAttio({ fail: '/notes' })
    const result = await syncShowRequestToAttio(request, deps(attio.fetchImpl))
    expect(result).toMatchObject({ status: 'failed', personId: 'person-new', dealId: 'deal-new' })
  })

  it('leaves the deal type off when Attio has no such option, and skips without a key', async () => {
    const attio = fakeAttio({ dealTypes: ['Resale'] })
    await syncShowRequestToAttio(request, deps(attio.fetchImpl))
    expect(all(attio.calls, 'POST', '/objects/deals/records')[0].body.data.values.deal_type).toBeUndefined()
    expect(await syncShowRequestToAttio(request, { apiKey: undefined, ownerEmail: 'o@x.test' })).toMatchObject({ status: 'skipped' })
  })
})
