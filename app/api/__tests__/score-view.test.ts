import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { PGlite } from '@electric-sql/pglite'
import { NextRequest } from 'next/server'
import { PDFDocument } from 'pdf-lib'
import { createScoresDb } from '@/lib/scores/__tests__/scores-db'
import { drawnText } from '@/lib/scores/__tests__/pdf-text'

/**
 * GET /scores/<slug> and GET /api/scores/<slug>/access (#102), against a real
 * schema: who gets the stamped PDF, who is sent back to the page and why, and
 * what is recorded afterwards.
 */

const state = vi.hoisted(() => ({
  db: null as unknown,
  afters: [] as (() => Promise<unknown>)[],
  downloads: [] as { bucket: string; path: string }[],
  object: null as Uint8Array | null,
}))
vi.mock('next/server', async (original) => ({
  ...(await original<typeof import('next/server')>()),
  after: (task: () => Promise<unknown>) => state.afters.push(task),
}))
vi.mock('@/lib/database', () => ({
  db: new Proxy({}, { get: (_t, prop) => (state.db as Record<string | symbol, unknown>)[prop] }),
}))
vi.mock('@/lib/utils/supabase/service', () => ({
  createServiceClient: () => ({
    storage: {
      from: (bucket: string) => ({
        download: async (path: string) => {
          state.downloads.push({ bucket, path })
          return state.object
            ? { data: new Blob([state.object as BlobPart]), error: null }
            : { data: null, error: new Error('object missing') }
        },
      }),
    },
  }),
}))
const attioSync = vi.hoisted(() => vi.fn())
vi.mock('@/lib/integrations/attio', () => ({ syncPerusalScoresToAttio: attioSync }))
const sendEmail = vi.hoisted(() => vi.fn())
vi.mock('@/lib/email/service', () => ({ sendEmail }))
const track = vi.hoisted(() => vi.fn(async () => {}))
vi.mock('@/lib/observability/events', () => ({ trackServerEvent: track }))
const reportError = vi.hoisted(() => vi.fn(async () => {}))
vi.mock('@/lib/observability/report-error', () => ({ reportError }))
vi.mock('@/lib/env', async (original) => ({ ...(await original<typeof import('@/lib/env')>()), getPosthogKey: () => 'phc_test' }))

import { GET as view, HEAD as head } from '@/app/scores/[arrangementSlug]/route'
import { GET as access } from '@/app/api/scores/[arrangementSlug]/access/route'
import { issueScorePass, SCORE_PASS_COOKIE } from '@/lib/scores/pass'

const dana = {
  name: 'Dana Director',
  email: 'dana@school.example',
  school: 'Rock Canyon HS',
  role: 'band_director' as const,
  browserId: 'browser-1',
}

let client: PGlite
const giveScore = async (arrangementId: number, { isPublic = false, url = `/api/files/${arrangementId}/download` } = {}) => {
  await client.query(
    `insert into files (id, file_name, original_name, file_type, file_size, mime_type, url, storage_path, show_id, arrangement_id, is_public)
     values ($1, 's.pdf', 'Full score.pdf', 'score', 1000, 'application/pdf', $2, $3, 7, $1, $4)`,
    [arrangementId, url, `scores/${arrangementId}.pdf`, isPublic]
  )
  await client.query(`update arrangements set perusal_score_file_id = $1 where id = $1`, [arrangementId])
}

type Options = { pass?: string | null; headers?: Record<string, string>; cookies?: string[] }
const request = (path: string, { pass = issueScorePass(dana), headers = {}, cookies = [] }: Options = {}) =>
  new NextRequest(`https://brightdesigns.band${path}`, {
    headers: { ...headers, cookie: [...(pass ? [`${SCORE_PASS_COOKIE}=${pass}`] : []), ...cookies].join('; ') },
  })
const params = (arrangementSlug: string) => ({ params: Promise.resolve({ arrangementSlug }) })
const open = (slug: string, options?: Options) => view(request(`/scores/${slug}`, options), params(slug))
const ask = (slug: string, options?: Options) => access(request(`/api/scores/${slug}/access`, options), params(slug))
const runAfters = async () => {
  for (const task of state.afters.splice(0)) await task()
}
const viewCount = async () => Number((await client.query<{ n: number }>('select count(*) as n from perusal_score_views')).rows[0].n)

beforeEach(async () => {
  const created = await createScoresDb()
  client = created.client
  const doc = await PDFDocument.create()
  doc.addPage()
  doc.addPage()
  Object.assign(state, { db: created.db, afters: [], downloads: [], object: await doc.save() })
  attioSync.mockReset().mockResolvedValue({ status: 'synced', recordUrl: null })
  sendEmail.mockReset().mockResolvedValue({ success: true })
  track.mockClear()
  reportError.mockClear()
  for (let id = 1; id <= 17; id++) await giveScore(id)
})

describe('GET /scores/<slug>', () => {
  it('serves the stamped score from the private bucket, uncacheable', async () => {
    const response = await open('part-1')
    expect(response.status).toBe(200)
    expect(response.headers.get('content-type')).toBe('application/pdf')
    expect(response.headers.get('cache-control')).toBe('private, no-store')
    expect(response.headers.get('content-disposition')).toBe('inline; filename="part-1-perusal.pdf"')
    expect(response.headers.get('x-robots-tag')).toBe('noindex')
    const pages = await drawnText(new Uint8Array(await response.arrayBuffer()))
    expect(pages).toHaveLength(2)
    for (const page of pages) {
      expect(page[0].text).toBe('PERUSAL ONLY')
      expect(page[1].text).toMatch(/^Prepared for Dana Director, Rock Canyon HS · /)
    }
    expect(state.downloads).toEqual([{ bucket: 'private', path: 'files/scores/1.pdf' }])
  })

  it.each([
    ['no pass', () => null],
    ['a tampered pass', () => `x${issueScorePass(dana)}`],
    ['an expired pass', () => issueScorePass(dana, new Date(Date.now() - 31 * 86_400_000))],
  ])('sends a visitor with %s back to the arrangement to ask, reading no file', async (_label, pass) => {
    const response = await open('part-1', { pass: pass() })
    expect(response.status).toBe(303)
    expect(response.headers.get('location')).toBe('https://brightdesigns.band/arrangements/part-1?score=request')
    expect(response.headers.get('cache-control')).toBe('private, no-store')
    expect(state.downloads).toEqual([])
    expect(await viewCount()).toBe(0)
  })

  it('is a 404 for an unknown part, a part with no score, and a slot file that is not private', async () => {
    await client.query(`update arrangements set perusal_score_file_id = null where id = 2`)
    await client.query(`update files set is_public = true, url = 'https://cdn.example/3.pdf' where id = 3`)
    for (const slug of ['nope', '1', 'part-2', 'part-3', '../files/1']) expect((await open(slug)).status).toBe(404)
    expect(state.downloads).toEqual([])
    expect(await viewCount()).toBe(0)
  })

  it('refuses the 16th score of the day without reading it, and still reopens an earlier one', async () => {
    for (let i = 1; i <= 15; i++) expect((await open(`part-${i}`)).status).toBe(200)
    const refused = await open('part-16')
    expect(refused.status).toBe(303)
    expect(refused.headers.get('location')).toBe('https://brightdesigns.band/arrangements/part-16?score=limit')
    expect(state.downloads).toHaveLength(15)
    expect((await open('part-1')).status).toBe(200)
  })

  it('never falls back to the original: a score that cannot be read or stamped is an error and is not counted', async () => {
    state.object = null
    expect((await open('part-1')).status).toBe(500)
    state.object = new TextEncoder().encode('SECRET ORIGINAL, not a pdf')
    const response = await open('part-1')
    expect(response.status).toBe(500)
    expect(await response.text()).not.toContain('SECRET')
    expect(await viewCount()).toBe(0)
    expect(reportError).toHaveBeenCalledTimes(2)
    await runAfters()
    expect(track).not.toHaveBeenCalled()
  })

  it('does not count a HEAD request as an open', async () => {
    expect(head().status).toBe(405)
  })

  it('serves nothing when the cap cannot be checked', async () => {
    await client.exec('drop table perusal_score_views')
    expect((await open('part-1')).status).toBe(500)
    expect(state.downloads).toEqual([])
  })
})

describe('after a score is opened', () => {
  const posthogCookie = `ph_phc_test_posthog=${encodeURIComponent(JSON.stringify({ distinct_id: 'visitor-1' }))}`

  it("tracks score.viewed as the visitor's own PostHog person, with where they came from", async () => {
    await open('part-1', { cookies: [posthogCookie], headers: { referer: 'https://brightdesigns.band/shows/starlight?x=1' } })
    await runAfters()
    expect(track).toHaveBeenCalledWith(
      'score.viewed',
      { arrangementId: 1, arrangementTitle: 'Part 1', showId: 7, showSlug: 'starlight', showTitle: 'Starlight', referrer: '/shows/starlight' },
      'visitor-1'
    )
  })

  it('falls back to the PostHog id sent with the form, then to the pass browser id', async () => {
    await open('part-1', { pass: issueScorePass({ ...dana, posthogId: 'from-form' }), cookies: ['ph_phc_test_posthog=garbage'] })
    await open('part-1')
    await runAfters()
    expect(track.mock.calls.map((call) => (call as unknown[])[2])).toEqual(['from-form', 'browser-1'])
  })

  it('tracks every open, and updates the Attio list only when a score is new', async () => {
    await open('part-1')
    await open('part-2')
    await open('part-1')
    await runAfters()
    expect(track).toHaveBeenCalledTimes(3)
    expect(attioSync).toHaveBeenCalledTimes(2)
    expect(attioSync.mock.calls[1].slice(0, 2)).toEqual([
      { email: 'dana@school.example', firstName: 'Dana', lastName: 'Director', school: 'Rock Canyon HS' },
      { opened: { latest: 'Part 2 (Starlight)', all: ['Part 1 (Starlight)', 'Part 2 (Starlight)'] } },
    ])
  })
})

describe('at the cap', () => {
  const reachCap = async () => {
    for (let i = 1; i <= 15; i++) await open(`part-${i}`)
    state.afters = []
  }

  it('emails hello@ once a day with who and what, and tags them in Attio', async () => {
    await reachCap()
    await open('part-16')
    await open('part-17')
    await ask('part-16')
    await runAfters()
    expect(sendEmail).toHaveBeenCalledTimes(1)
    const email = sendEmail.mock.calls[0][0]
    expect(email).toMatchObject({ to: 'hello@brightdesigns.band', replyTo: 'dana@school.example' })
    for (const text of ['Dana Director', 'Rock Canyon HS', 'dana@school.example', 'Part 1 (Starlight)', 'Part 15 (Starlight)']) {
      expect(email.text).toContain(text)
      expect(email.html).toContain(text)
    }
    expect(attioSync).toHaveBeenCalledTimes(1)
    expect(attioSync.mock.calls[0][1]).toEqual({ hitLimit: true })
  })

  it('answers the visitor the same when the email and Attio both fail', async () => {
    await reachCap()
    sendEmail.mockRejectedValue(new Error('mail down'))
    attioSync.mockRejectedValue(new Error('attio down'))
    expect((await open('part-16')).status).toBe(303)
    await expect(runAfters()).resolves.toBeUndefined()
    expect(attioSync).toHaveBeenCalledTimes(1)
    expect(reportError).toHaveBeenCalledTimes(2)
  })
})

describe('a limit email that keeps failing', () => {
  it('is tried three times that day, and Attio is written once, however often they click', async () => {
    for (let i = 1; i <= 15; i++) await open(`part-${i}`)
    state.afters = []
    sendEmail.mockResolvedValue({ success: false, error: 'mail down' })
    for (let i = 0; i < 8; i++) {
      await (i % 2 ? open('part-16') : ask('part-17'))
      await runAfters()
    }
    expect(sendEmail).toHaveBeenCalledTimes(3)
    expect(attioSync).toHaveBeenCalledTimes(1)
    expect(reportError).toHaveBeenCalledTimes(3)
  })
})

describe('too many requests with one pass', () => {
  it('are refused by both routes before anything is read', async () => {
    let response = await ask('part-1')
    for (let i = 0; i < 120 && response.status === 200; i++) response = await ask('part-1')
    expect(response.status).toBe(429)
    const refused = await open('part-1')
    expect(refused.status).toBe(429)
    expect(Number(refused.headers.get('retry-after'))).toBeGreaterThan(0)
    expect(state.downloads).toEqual([])
  })
})

describe('GET /api/scores/<slug>/access', () => {
  it('says which of the four things clicking the button should do, without using up a score', async () => {
    const granted = await ask('part-1')
    expect(granted.status).toBe(200)
    expect(granted.headers.get('cache-control')).toBe('private, no-store')
    expect(await granted.json()).toEqual({ access: 'granted', url: '/scores/part-1' })
    expect(await viewCount()).toBe(0)

    expect(await (await ask('part-1', { pass: null })).json()).toEqual({ access: 'no_pass' })

    const missing = await ask('nope')
    expect(missing.status).toBe(404)
    expect(await missing.json()).toEqual({ access: 'no_score' })

    for (let i = 1; i <= 15; i++) await open(`part-${i}`)
    expect(await (await ask('part-16')).json()).toEqual({ access: 'cap_reached', limit: 15 })
    expect(await (await ask('part-3')).json()).toEqual({ access: 'granted', url: '/scores/part-3' })
  })
})
