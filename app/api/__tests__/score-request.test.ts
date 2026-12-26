import { beforeEach, describe, expect, it, vi } from 'vitest'
import { NextRequest } from 'next/server'

/**
 * POST /api/scores/request (#102): the perusal score form. Gated like the
 * contact form; stores the lead, syncs it to Attio after the response, and
 * sets the score pass.
 */

const state = vi.hoisted(() => ({
  turnstile: true,
  limited: false,
  insertFails: false,
  order: [] as string[],
  inserted: [] as Record<string, unknown>[],
  updated: [] as Record<string, unknown>[],
  afters: [] as (() => Promise<unknown>)[],
}))
const attioSync = vi.hoisted(() => vi.fn())
const sendEmail = vi.hoisted(() => vi.fn())

vi.mock('next/server', async (original) => ({
  ...(await original<typeof import('next/server')>()),
  after: (task: () => Promise<unknown>) => state.afters.push(task),
}))
vi.mock('@/lib/turnstile', () => ({
  verifyTurnstile: async () => {
    state.order.push('turnstile')
    return state.turnstile
  },
}))
vi.mock('@/lib/rate-limit', async (original) => ({
  ...(await original<typeof import('@/lib/rate-limit')>()),
  consume: async (key: string) => {
    state.order.push(`limit ${key}`)
    return { allowed: !state.limited, remaining: 0, retryAfterSeconds: 90 }
  },
}))
vi.mock('@/lib/integrations/attio', () => ({ syncSubmissionToAttio: attioSync }))
vi.mock('@/lib/email/service', () => ({ sendEmail }))
vi.mock('@/lib/observability/report-error', () => ({ reportError: vi.fn(async () => {}) }))
const track = vi.hoisted(() => vi.fn(async () => {}))
vi.mock('@/lib/observability/events', () => ({ trackServerEvent: track }))
vi.mock('@/lib/database', () => ({
  db: {
    insert: () => ({
      values: (row: Record<string, unknown>) => ({
        returning: async () => {
          if (state.insertFails) throw new Error('db down')
          state.order.push('insert')
          state.inserted.push(row)
          return [{ id: 41 }]
        },
      }),
    }),
    update: () => ({
      set: (values: Record<string, unknown>) => ({ where: async () => void state.updated.push(values) }),
    }),
  },
}))

import { POST } from '@/app/api/scores/request/route'
import { readScorePass, SCORE_PASS_COOKIE } from '@/lib/scores/pass'

const valid = {
  name: 'Dana Q. Director',
  email: 'Dana@School.example',
  school: 'Rock Canyon HS',
  role: 'band_director',
  termsAgreed: true,
  turnstileToken: 'tok',
  pageUrl: '/arrangements/part-1',
  posthogId: '0190-abc',
}

const post = (body: unknown, cookie?: string) =>
  POST(
    new NextRequest('https://brightdesigns.band/api/scores/request', {
      method: 'POST',
      headers: { 'x-nf-client-connection-ip': '1.2.3.4', ...(cookie ? { cookie: `${SCORE_PASS_COOKIE}=${cookie}` } : {}) },
      body: typeof body === 'string' ? body : JSON.stringify(body),
    })
  )
const passOf = (response: Awaited<ReturnType<typeof post>>) => response.cookies.get(SCORE_PASS_COOKIE)?.value
const runAfters = () => Promise.all(state.afters.map((task) => task()))

beforeEach(() => {
  Object.assign(state, { turnstile: true, limited: false, insertFails: false, order: [], inserted: [], updated: [], afters: [] })
  attioSync.mockReset().mockResolvedValue({ status: 'synced', recordUrl: 'https://app.attio.com/d1' })
  track.mockClear()
  sendEmail.mockClear()
  vi.unstubAllEnvs()
})

describe('POST /api/scores/request', () => {
  it('answers success and sets a pass naming the requester', async () => {
    const response = await post(valid)
    expect(response.status).toBe(200)
    expect(await response.json()).toEqual({ success: true })
    expect(response.headers.get('cache-control')).toBe('private, no-store')
    expect(readScorePass(passOf(response))).toEqual({
      name: 'Dana Q. Director',
      email: 'dana@school.example',
      school: 'Rock Canyon HS',
      role: 'band_director',
      browserId: expect.stringMatching(/^[0-9a-f-]{36}$/),
      posthogId: '0190-abc',
    })
    expect(response.headers.get('set-cookie')).toMatch(/HttpOnly/i)
  })

  it('stores a score_request lead with the terms agreed', async () => {
    await post(valid)
    expect(state.inserted).toEqual([
      expect.objectContaining({
        firstName: 'Dana',
        lastName: 'Q. Director',
        email: 'dana@school.example',
        school: 'Rock Canyon HS',
        source: 'score_request',
        privacyAgreed: true,
        ipAddress: '1.2.3.4',
        pageUrl: '/arrangements/part-1',
      }),
    ])
    expect(JSON.stringify(state.inserted)).not.toContain('tok')
    await runAfters()
    expect(track).toHaveBeenCalledWith('contact.received', { type: 'score_request', source: 'score_request' })
  })

  it('syncs to Attio after the response, records the link, and emails nobody', async () => {
    await post(valid)
    expect(attioSync).not.toHaveBeenCalled()
    await runAfters()
    expect(attioSync.mock.calls[0][0]).toMatchObject({ kind: 'score_request', email: 'dana@school.example', role: 'Band director', submissionId: 41 })
    expect(state.updated).toEqual([expect.objectContaining({ attioRecordUrl: 'https://app.attio.com/d1' })])
    expect(sendEmail).not.toHaveBeenCalled()
  })

  it('still succeeds when Attio is down', async () => {
    attioSync.mockRejectedValue(new Error('attio down'))
    expect((await post(valid)).status).toBe(200)
    await expect(runAfters()).resolves.toBeDefined()
  })

  it.each([
    ['name', ''],
    ['name', 'Dana\nDirector'],
    ['email', 'not-an-email'],
    ['school', '   '],
    ['role', 'wizard'],
    ['termsAgreed', false],
    ['turnstileToken', ''],
  ])('refuses a bad %s (%j) before doing anything', async (field, value) => {
    const response = await post({ ...valid, [field]: value })
    expect(response.status).toBe(400)
    expect((await response.json()).details.fieldErrors).toHaveProperty(field)
    expect(state.order).toEqual([])
    expect(passOf(response)).toBeUndefined()
  })

  it.each(['name', 'email', 'school', 'role', 'termsAgreed', 'turnstileToken'])('requires %s', async (field) => {
    expect((await post({ ...valid, [field]: undefined })).status).toBe(400)
  })

  it('refuses a body that is not JSON', async () => {
    expect((await post('{nope')).status).toBe(400)
  })

  it('rate-limits before Turnstile, in its own bucket, and stores nothing', async () => {
    state.limited = true
    const response = await post(valid)
    expect(response.status).toBe(429)
    expect(response.headers.get('retry-after')).toBe('90')
    expect(state.order).toEqual(['limit score:1.2.3.4'])
  })

  it('stores nothing and sets no pass when Turnstile fails', async () => {
    state.turnstile = false
    const response = await post(valid)
    expect(response.status).toBe(400)
    expect(state.inserted).toEqual([])
    expect(passOf(response)).toBeUndefined()
  })

  it('keeps the browser id when the same browser fills it in again with another email', async () => {
    const first = passOf(await post(valid))!
    const second = passOf(await post({ ...valid, email: 'other@school.example' }, first))!
    expect(readScorePass(second)).toMatchObject({ email: 'other@school.example', browserId: readScorePass(first)!.browserId })
  })

  it('sets no pass when the lead could not be stored', async () => {
    state.insertFails = true
    const response = await post(valid)
    expect(response.status).toBe(500)
    expect(passOf(response)).toBeUndefined()
  })

  it('fails closed in production without SCORE_PASS_SECRET, storing nothing', async () => {
    vi.stubEnv('NODE_ENV', 'production')
    const response = await post(valid)
    expect(response.status).toBe(500)
    expect(passOf(response)).toBeUndefined()
    expect(state.inserted).toEqual([])
  })
})
