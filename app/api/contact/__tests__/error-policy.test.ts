import { describe, it, expect, vi, beforeEach } from 'vitest'

// The error policy for POST /api/contact (#124, #128): never report success
// when neither the row nor the admin email exists; once the row is stored,
// email failures are reported and recorded on the row but the visitor gets 200.

const insert = vi.hoisted(() => vi.fn((_row: unknown) => Promise.resolve([{ id: 41 }] as Array<{ id: number }>)))
const update = vi.hoisted(() => vi.fn(async (_values: unknown) => {}))
const report = vi.hoisted(() => vi.fn(async (_error: unknown, _context: unknown) => {}))
const send = vi.hoisted(() =>
  vi.fn(async (_payload: { to: string | string[]; subject: string }) => ({ success: true }) as { success: boolean; error?: string })
)
vi.mock('@/lib/database', () => ({
  db: {
    insert: () => ({ values: (row: unknown) => ({ returning: () => insert(row) }) }),
    update: () => ({ set: (values: unknown) => ({ where: () => update(values) }) }),
  },
}))
vi.mock('@/lib/database/schema', () => ({ contactSubmissions: { id: 'id' } }))
vi.mock('@/lib/integrations/attio', () => ({
  syncSubmissionToAttio: async () => ({ status: 'skipped', reason: 'ATTIO_API_KEY is not set' }),
}))
vi.mock('@/lib/observability/report-error', () => ({ reportError: report }))
vi.mock('@/lib/email/service', () => ({ sendEmail: send }))
vi.mock('@/lib/rate-limit', () => ({ consume: async () => ({ allowed: true }), getClientIp: () => '1.2.3.4' }))
vi.mock('@/lib/turnstile', () => ({ verifyTurnstile: async () => true }))
vi.mock('@/lib/env.server', () => ({ getEnv: () => ({ ADMIN_EMAIL: 'admin@example.com' }) }))
vi.mock('@/lib/observability/events', () => ({ trackServerEvent: async () => {} }))
vi.mock('@/lib/services/resources', () => ({ getResource: async () => null }))

import { POST } from '../route'

const VISITOR = 'pat@school.example'

const request = () =>
  POST(
    new Request('http://localhost/api/contact', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ name: 'Pat Director', email: VISITOR, message: 'Hello', type: 'contact', turnstileToken: 'tok' }),
    }) as never
  )

const isConfirmation = (payload: { to: string | string[] }) => payload.to === VISITOR
const failAdmin = () =>
  send.mockImplementation(async (p) => (isConfirmation(p) ? { success: true } : { success: false, error: 'admin bounced' }))
const failConfirmation = () =>
  send.mockImplementation(async (p) => (isConfirmation(p) ? { success: false, error: 'bad domain' } : { success: true }))
const operations = () => report.mock.calls.map(([, context]) => (context as { operation: string }).operation)

beforeEach(() => {
  insert.mockReset().mockResolvedValue([{ id: 41 }])
  update.mockClear()
  report.mockClear()
  send.mockReset().mockResolvedValue({ success: true })
})

describe('POST /api/contact when the row is not stored', () => {
  beforeEach(() => {
    insert.mockRejectedValue(new Error('column "x" does not exist'))
  })

  it('reports the insert failure', async () => {
    await request()
    expect(report).toHaveBeenCalledWith(expect.any(Error), expect.objectContaining({ operation: 'contact.insert', type: 'contact' }))
  })

  it('still emails staff, marked NOT SAVED, and returns 200', async () => {
    const res = await request()
    expect(res.status).toBe(200)
    const admin = send.mock.calls.map(([p]) => p).find((p) => !isConfirmation(p))!
    expect(admin.subject).toMatch(/^\[NOT SAVED\] /)
  })

  it('returns 500 when the admin email also fails, so the visitor retries', async () => {
    failAdmin()
    const res = await request()
    expect(res.status).toBe(500)
    expect(await res.json()).not.toHaveProperty('success')
    expect(operations()).toEqual(expect.arrayContaining(['contact.insert', 'contact.adminEmail']))
  })

  it('writes nothing back to a row that does not exist', async () => {
    await request()
    expect(update).not.toHaveBeenCalled()
  })
})

describe('POST /api/contact when the row is stored', () => {
  it('records that the emails went out on the row', async () => {
    const res = await request()
    expect(res.status).toBe(200)
    expect(insert).toHaveBeenCalledTimes(1)
    expect(update).toHaveBeenCalledWith({ emailSent: true, emailSentAt: expect.any(Date), emailError: null })
    expect(report).not.toHaveBeenCalled()
  })

  it('does not mark the admin email NOT SAVED', async () => {
    await request()
    const admin = send.mock.calls.map(([p]) => p).find((p) => !isConfirmation(p))!
    expect(admin.subject).not.toContain('NOT SAVED')
  })

  it('returns 200 when the confirmation fails, and reports and records it', async () => {
    failConfirmation()
    const res = await request()
    expect(res.status).toBe(200)
    expect(await res.json()).toEqual({ success: true })
    expect(insert).toHaveBeenCalledTimes(1)
    expect(report).toHaveBeenCalledWith(
      expect.any(Error),
      expect.objectContaining({ operation: 'contact.confirmationEmail', submissionId: 41 })
    )
    expect(update).toHaveBeenCalledWith({
      emailSent: true,
      emailSentAt: expect.any(Date),
      emailError: expect.stringContaining('bad domain'),
    })
  })

  it('returns 200 when the admin email fails, and reports and records it', async () => {
    failAdmin()
    const res = await request()
    expect(res.status).toBe(200)
    expect(report).toHaveBeenCalledWith(
      expect.any(Error),
      expect.objectContaining({ operation: 'contact.adminEmail', submissionId: 41 })
    )
    expect(update).toHaveBeenCalledWith({
      emailSent: false,
      emailSentAt: null,
      emailError: expect.stringContaining('admin bounced'),
    })
  })

  it('returns 200 when sendEmail itself throws for the confirmation', async () => {
    send.mockImplementation(async (p) => {
      if (isConfirmation(p)) throw new Error('network')
      return { success: true }
    })
    const res = await request()
    expect(res.status).toBe(200)
    expect(operations()).toContain('contact.confirmationEmail')
  })

  it('never puts the visitor email in a report', async () => {
    failConfirmation()
    await request()
    expect(JSON.stringify(report.mock.calls.map(([, c]) => c))).not.toContain(VISITOR)
  })
})
