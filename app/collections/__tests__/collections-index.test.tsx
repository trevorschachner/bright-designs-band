import { describe, expect, it, vi } from 'vitest'
import { renderToStaticMarkup } from 'react-dom/server'

/**
 * The /collections index: each card's count is the uncapped count that decides
 * publishing (not the length of a capped page read), and its covers come from
 * a three-row, art-only read. The heavy per-collection show read is not used.
 */

const { getShowsByFilter, getCollectionCovers } = vi.hoisted(() => ({
  getShowsByFilter: vi.fn(),
  getCollectionCovers: vi.fn(async () => [
    { id: 1, art: 'https://cdn.example/1.webp' },
    { id: 2, art: 'https://cdn.example/2.webp' },
    { id: 3, art: 'https://cdn.example/3.webp' },
  ]),
}))
vi.mock('@/lib/services/shows', () => ({
  getShowsByFilter,
  getCollectionCovers,
  getCollectionCounts: vi.fn(async () => ({ 'easy-marching-band-shows': 61, 'indoor-winds-shows': 0 })),
}))

describe('/collections', () => {
  it('shows the full count, three covers, and never makes the full show read', async () => {
    const { default: Page } = await import('../page')
    const html = renderToStaticMarkup(await Page())
    expect(html).toContain('61 shows')
    expect(html.match(/cdn\.example/g)?.length).toBeGreaterThanOrEqual(3)
    expect(getShowsByFilter).not.toHaveBeenCalled()
    expect(getCollectionCovers).toHaveBeenCalled()
    // No SEO keyword pills on the cards.
    expect(html).not.toContain('beginner marching band shows')
  })
})
