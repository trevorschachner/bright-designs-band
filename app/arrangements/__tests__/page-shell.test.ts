import { describe, expect, it, vi } from 'vitest'

/** The heading and skeleton do not wait for the Year chips' read: it sits inside Suspense. */

vi.mock('@/lib/services/arrangements', async (original) => ({
  ...(await original<typeof import('@/lib/services/arrangements')>()),
  getArrangementYears: vi.fn(() => new Promise<number[]>(() => {})),
}))

describe('app/arrangements/page.tsx', () => {
  it('renders the page shell while the years are still loading', async () => {
    const { default: ArrangementsPage } = await import('../page')
    await expect(ArrangementsPage({ searchParams: Promise.resolve({}) })).resolves.toBeTruthy()
  }, 3_000)
})
