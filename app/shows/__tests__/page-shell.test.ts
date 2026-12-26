import { describe, expect, it, vi } from 'vitest'

/** The hero and skeleton do not wait for the filter values' read: it sits inside Suspense. */

vi.mock('@/lib/services/shows', async (original) => ({
  ...(await original<typeof import('@/lib/services/shows')>()),
  getShowFilterOptions: vi.fn(() => new Promise<never>(() => {})),
}))

describe('app/shows/page.tsx', () => {
  it('renders the page shell while the filter values are still loading', async () => {
    const { default: ShowsPage } = await import('../page')
    await expect(ShowsPage({ searchParams: Promise.resolve({}) })).resolves.toBeTruthy()
  }, 3_000)
})
