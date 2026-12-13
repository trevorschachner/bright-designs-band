import { beforeEach, describe, expect, it, vi } from 'vitest'

/**
 * GET /api/resources/[id]: the public answer comes from the masked service
 * read, and a staff read of a draft gets the full row (URL included) from the
 * uncached admin read.
 */

const m = vi.hoisted(() => ({
  guard: vi.fn(),
  getResource: vi.fn(),
  getResourceForAdmin: vi.fn(),
}))
vi.mock('@/lib/auth/guard', () => ({ guard: m.guard }))
vi.mock('@/lib/services/resources', () => ({
  getResource: m.getResource,
  getResourceForAdmin: m.getResourceForAdmin,
}))

import { GET } from '@/app/api/resources/[id]/route'

const staff = { denied: null, email: 'a@b.c', role: 'editor' }
const anon = { denied: new Response(null, { status: 401 }) }
const draft = { id: 3, isActive: false, requiresContactForm: true, fileUrl: null }
const draftFull = { ...draft, fileUrl: 'https://files.example/draft.pdf' }

const call = (id: string) => GET(new Request(`http://localhost/api/resources/${id}`) as never, { params: Promise.resolve({ id }) })

beforeEach(() => {
  for (const fn of Object.values(m)) fn.mockReset()
  m.getResourceForAdmin.mockResolvedValue(draftFull)
})

describe('GET /api/resources/[id]', () => {
  it('serves an active resource from the masked public read', async () => {
    m.getResource.mockResolvedValue({ id: 1, isActive: true, requiresContactForm: true, fileUrl: null })
    const res = await call('1')
    expect((await res.json()).fileUrl).toBeNull()
    expect(m.getResourceForAdmin).not.toHaveBeenCalled()
  })

  it('gives staff the full draft row, URL included', async () => {
    m.getResource.mockResolvedValue(draft)
    m.guard.mockResolvedValue(staff)
    const res = await call('3')
    expect((await res.json()).data.fileUrl).toBe('https://files.example/draft.pdf')
    expect(m.getResourceForAdmin).toHaveBeenCalledWith('3')
  })

  it('404s a draft for anyone else without the admin read', async () => {
    m.getResource.mockResolvedValue(draft)
    m.guard.mockResolvedValue(anon)
    const res = await call('3')
    expect(res.status).toBe(404)
    expect(m.getResourceForAdmin).not.toHaveBeenCalled()
  })
})
