import { describe, it, expect, beforeEach, vi } from 'vitest'

import { getRelatedShows } from '@/lib/services/shows'

const { unstableCache, findMany } = vi.hoisted(() => ({
  unstableCache: vi.fn(
    (fn: (...a: unknown[]) => unknown, _key: string[], _opts: { tags: string[]; revalidate: number }) => fn,
  ),
  findMany: vi.fn<(opts: unknown) => Promise<unknown[]>>(),
}))
vi.mock('next/cache', () => ({ unstable_cache: unstableCache }))
vi.mock('@/lib/database', () => ({
  isDatabaseConfigured: () => true,
  db: { query: { shows: { findMany } } },
}))

const row = (id: number, difficulty: string | null, tagNames: string[] = [], createdAt = '2025-01-01T00:00:00Z') => ({
  id,
  title: `Show ${id}`,
  slug: `show-${id}`,
  description: null,
  year: 2025,
  difficulty,
  duration: null,
  thumbnailUrl: null,
  graphicUrl: null,
  featured: false,
  createdAt: new Date(createdAt),
  showsToTags: tagNames.map((name, i) => ({ tag: { id: i + 1, name } })),
  showArrangements: [],
  files: [],
})

beforeEach(() => findMany.mockReset())

describe('getRelatedShows', () => {
  it('ranks by shared theme tags (x2) plus same difficulty, max 3', async () => {
    // Rows arrive newest first, as the query orders them.
    findMany.mockResolvedValue([
      row(2, 'Intermediate'), // 1
      row(3, 'Advanced', ['Theme: Nature']), // 2
      row(4, 'Beginner'), // 0: dropped
      row(5, 'Intermediate', ['Theme: Nature', 'Theme: Story']), // 5
      row(6, 'Intermediate', ['Theme: Nature']), // 3
    ])
    const result = await getRelatedShows(1, 'Intermediate', ['Theme: Nature', 'Theme: Story', 'Small Band'])
    expect(result.map((s) => s.id)).toEqual([5, 6, 3])
  })

  it('breaks ties by query order (newest first)', async () => {
    findMany.mockResolvedValue([
      row(7, 'Advanced', ['Theme: Dark'], '2026-01-01T00:00:00Z'),
      row(8, 'Advanced', ['Theme: Dark'], '2025-01-01T00:00:00Z'),
      row(9, 'Advanced', ['Theme: Dark'], '2024-01-01T00:00:00Z'),
      row(10, 'Advanced', ['Theme: Dark'], '2023-01-01T00:00:00Z'),
    ])
    const result = await getRelatedShows(1, 'Advanced', ['Theme: Dark'])
    expect(result.map((s) => s.id)).toEqual([7, 8, 9])
  })

  it('reads the whole catalog, not a capped page of it', async () => {
    findMany.mockResolvedValue([])
    await getRelatedShows(1, null, [])
    expect(findMany.mock.calls[0][0]).not.toHaveProperty('limit')
  })

  it('ranks from a light read, then loads card data for the top 3 only', async () => {
    const rows = [row(2, 'Intermediate'), row(3, 'Advanced', ['Theme: Nature']), row(4, 'Beginner')]
    // The card read comes back in database order; the result keeps rank order.
    findMany.mockResolvedValueOnce(rows).mockResolvedValueOnce([rows[1], rows[0]].reverse())
    const result = await getRelatedShows(1, 'Intermediate', ['Theme: Nature'])
    expect(result.map((s) => s.id)).toEqual([3, 2])
    expect(findMany).toHaveBeenCalledTimes(2)
    const light = findMany.mock.calls[0][0] as { columns: Record<string, true>; with: Record<string, unknown> }
    expect(Object.keys(light.columns).sort()).toEqual(['difficulty', 'id'])
    expect(Object.keys(light.with)).toEqual(['showsToTags'])
    const full = findMany.mock.calls[1][0] as { with: Record<string, unknown> }
    expect(Object.keys(full.with).sort()).toEqual(['files', 'showArrangements', 'showsToTags'])
  })

  it('skips the card read when nothing ranks', async () => {
    findMany.mockResolvedValueOnce([row(2, 'Beginner')])
    expect(await getRelatedShows(1, 'Advanced', [])).toEqual([])
    expect(findMany).toHaveBeenCalledTimes(1)
  })

  it('does not count non-theme tags', async () => {
    findMany.mockResolvedValue([row(2, 'Beginner', ['Small Band'])])
    expect(await getRelatedShows(1, 'Advanced', ['Small Band'])).toEqual([])
  })

  it('returns nothing when neither theme nor difficulty match', async () => {
    findMany.mockResolvedValue([row(2, 'Beginner')])
    expect(await getRelatedShows(1, 'Advanced', [])).toEqual([])
  })

  it('is cached under related-shows-v4 with shows, arrangements and tags tags', async () => {
    findMany.mockResolvedValue([])
    await getRelatedShows(1, null, [])
    const call = unstableCache.mock.calls.find((c) => c[1].includes('related-shows-v4'))
    expect(call).toBeTruthy()
    expect([...call![2].tags].sort()).toEqual(['arrangements', 'shows', 'tags'])
  })
})
