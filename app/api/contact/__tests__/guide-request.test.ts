import { describe, it, expect, vi, beforeEach } from 'vitest'

// #127: a guide request names the guide the visitor asked for, looked up on the
// server by resourceId. The client-sent title is never trusted.

const insert = vi.hoisted(() => vi.fn((_row: unknown) => Promise.resolve([{ id: 9 }] as Array<{ id: number }>)))
const sent = vi.hoisted(() => [] as Array<{ to: string | string[]; subject: string; html: string; text?: string }>)
const attioSync = vi.hoisted(() => vi.fn(async (_submission: unknown) => ({ status: 'skipped', reason: 'no key' })))
const resources = vi.hoisted(() => {
  const row = (id: number, title: string, isActive: boolean, requiresContactForm: boolean) => ({
    id, title, slug: `r-${id}`, description: null, fileUrl: null, imageUrl: null,
    isActive, requiresContactForm, downloadCount: 0, createdAt: null, updatedAt: null,
  })
  return new Map([
    [1, row(1, 'Visual Technique Guide', true, true)],
    [2, row(2, 'Percussion Warm-up Book', true, true)],
    [3, row(3, 'Retired Guide', false, true)],
    [4, row(4, 'Free Drill Chart', true, false)],
  ])
})
const getResource = vi.hoisted(() => vi.fn(async (id: string) => resources.get(Number(id)) ?? null))
vi.mock('@/lib/database', () => ({
  db: {
    insert: () => ({ values: (row: unknown) => ({ returning: () => insert(row) }) }),
    update: () => ({ set: () => ({ where: async () => {} }) }),
  },
}))
vi.mock('@/lib/database/schema', () => ({ contactSubmissions: { id: 'id' } }))
vi.mock('@/lib/integrations/attio', () => ({ syncSubmissionToAttio: attioSync }))
vi.mock('@/lib/observability/report-error', () => ({ reportError: async () => {} }))
vi.mock('@/lib/email/service', () => ({
  sendEmail: async (payload: (typeof sent)[number]) => {
    sent.push(payload)
    return { success: true }
  },
}))
vi.mock('@/lib/rate-limit', () => ({ consume: async () => ({ allowed: true }), getClientIp: () => '1.2.3.4' }))
vi.mock('@/lib/turnstile', () => ({ verifyTurnstile: async () => true }))
vi.mock('@/lib/env.server', () => ({ getEnv: () => ({ ADMIN_EMAIL: 'admin@example.com' }) }))
vi.mock('@/lib/observability/events', () => ({ trackServerEvent: async () => {} }))
vi.mock('@/lib/services/resources', () => ({ getResource }))

import { POST } from '../route'

const post = (fields: Record<string, unknown>) =>
  POST(
    new Request('http://localhost/api/contact', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        name: 'Pat Director',
        email: 'pat@school.example',
        school: 'Anytown HS',
        type: 'resource_download',
        turnstileToken: 'tok',
        ...fields,
      }),
    }) as never
  )

beforeEach(() => {
  insert.mockClear()
  attioSync.mockClear()
  getResource.mockClear()
  sent.length = 0
})

describe('POST /api/contact guide request', () => {
  it('stores, emails and syncs the title of the guide that was asked for', async () => {
    const res = await post({ resourceId: 2, resourceTitle: 'Visual Technique Guide' })
    expect(res.status).toBe(200)
    expect(getResource).toHaveBeenCalledWith('2')

    const row = insert.mock.calls[0][0] as Record<string, string>
    expect(row.service).toBe('Percussion Warm-up Book')
    expect(row.message).toContain('Percussion Warm-up Book')
    expect(JSON.stringify(row)).not.toContain('Visual Technique')

    expect(sent).toHaveLength(1)
    expect(sent[0].subject).toBe('Guide request: Percussion Warm-up Book - Pat Director')
    expect(sent[0].text).toContain('Percussion Warm-up Book')
    expect(`${sent[0].html}${sent[0].text}`).not.toContain('Visual Technique')

    const [submission] = attioSync.mock.calls[0] as unknown as [Record<string, unknown>]
    expect(submission).toMatchObject({ kind: 'resource_download' })
    expect(JSON.stringify(submission)).toContain('Percussion Warm-up Book')
    expect(JSON.stringify(submission)).not.toContain('Visual Technique')
  })

  it('still names the Visual Technique Guide when that is the one asked for', async () => {
    await post({ resourceId: 1 })
    expect((insert.mock.calls[0][0] as Record<string, string>).service).toBe('Visual Technique Guide')
    expect(sent[0].subject).toBe('Guide request: Visual Technique Guide - Pat Director')
  })

  it.each([
    ['unknown', { resourceId: 999 }],
    ['inactive', { resourceId: 3 }],
    ['ungated', { resourceId: 4 }],
    ['missing', {}],
  ])('rejects an %s resource without storing or emailing', async (_label, fields) => {
    const res = await post(fields)
    expect(res.status).toBe(400)
    expect(insert).not.toHaveBeenCalled()
    expect(sent).toHaveLength(0)
    expect(attioSync).not.toHaveBeenCalled()
  })

  it('rejects a resourceId that is not a positive integer', async () => {
    const res = await post({ resourceId: '2' })
    expect(res.status).toBe(400)
    expect(getResource).not.toHaveBeenCalled()
  })
})
