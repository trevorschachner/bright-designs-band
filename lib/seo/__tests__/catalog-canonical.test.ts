import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { beforeEach, describe, expect, it, vi } from 'vitest'

beforeEach(() => {
  vi.stubEnv('NEXT_PUBLIC_SITE_URL', 'https://brightdesigns.band')
})

const base = { conditions: [], sort: [], page: 1, limit: 24 }

describe('catalogCanonical', () => {
  it('is the bare path for the first page', async () => {
    const { catalogCanonical } = await import('@/lib/seo/metadata')
    expect(catalogCanonical('/shows', base, 24)).toBe('https://brightdesigns.band/shows')
  })

  it('is self-referencing for a later page of the unfiltered catalog', async () => {
    // Pointing page 2 at page 1 tells Google page 2 is a duplicate, so the
    // shows only linked from page 2 are not discovered through it.
    const { catalogCanonical } = await import('@/lib/seo/metadata')
    expect(catalogCanonical('/shows', { ...base, page: 2 }, 24)).toBe('https://brightdesigns.band/shows?page=2')
    expect(catalogCanonical('/arrangements', { ...base, page: 3 }, 24)).toBe('https://brightdesigns.band/arrangements?page=3')
  })

  it('falls back to the bare path for filtered, searched, sorted or resized views', async () => {
    const { catalogCanonical } = await import('@/lib/seo/metadata')
    const bare = 'https://brightdesigns.band/shows'
    expect(catalogCanonical('/shows', { ...base, page: 2, search: 'space' }, 24)).toBe(bare)
    expect(catalogCanonical('/shows', { ...base, page: 2, conditions: [{ field: 'difficulty', operator: 'equals', value: 'Advanced' }] }, 24)).toBe(bare)
    expect(catalogCanonical('/shows', { ...base, page: 2, sort: [{ field: 'title', direction: 'asc' }] }, 24)).toBe(bare)
    expect(catalogCanonical('/shows', { ...base, page: 2, limit: 12 }, 24)).toBe(bare)
    expect(catalogCanonical('/shows', { ...base, page: 2, featured: true }, 24)).toBe(bare)
  })
})

describe('catalog pages', () => {
  it('give ?page=2 its own canonical', async () => {
    const shows = await import('../../../app/shows/page')
    const arrangements = await import('../../../app/arrangements/page')
    expect((await shows.generateMetadata({ searchParams: Promise.resolve({ page: '2' }) })).alternates?.canonical)
      .toBe('https://brightdesigns.band/shows?page=2')
    expect((await arrangements.generateMetadata({ searchParams: Promise.resolve({ page: '2' }) })).alternates?.canonical)
      .toBe('https://brightdesigns.band/arrangements?page=2')
    expect((await shows.generateMetadata({ searchParams: Promise.resolve({}) })).alternates?.canonical)
      .toBe('https://brightdesigns.band/shows')
  })
})

describe('root layout', () => {
  it('does not hardcode robots tags that would contradict a page-level noindex', () => {
    const source = readFileSync(join(process.cwd(), 'app/layout.tsx'), 'utf8')
    expect(source).not.toMatch(/<meta name="(robots|googlebot)"/)
  })

  it('keeps filtered, searched and sorted views out of the index but lets their links be followed (#83)', async () => {
    const { catalogRobots } = await import('@/lib/seo/metadata')
    const noindex = { index: false, follow: true }
    expect(catalogRobots(base, 24)).toBeUndefined()
    expect(catalogRobots({ ...base, page: 3 }, 24)).toBeUndefined()
    expect(catalogRobots({ ...base, search: 'tango' }, 24)).toEqual(noindex)
    expect(catalogRobots({ ...base, conditions: [{ field: 'grade', operator: 'in', value: undefined, values: ['3_4'] }] }, 24)).toEqual(noindex)
    expect(catalogRobots({ ...base, sort: [{ field: 'title', direction: 'asc' }] }, 24)).toEqual(noindex)
    expect(catalogRobots({ ...base, limit: 12 }, 24)).toEqual(noindex)
  })
})

describe('filtered arrangement URLs', () => {
  it.each(['size=large', 'length=over-3m', 'audio=yes', 'year=2026', 'from=standalone', 'sort=-year'])(
    '?%s is noindex with the base canonical',
    async (qs) => {
      const { generateMetadata } = await import('../../../app/arrangements/page')
      const metadata = await generateMetadata({
        searchParams: Promise.resolve({ ...Object.fromEntries(new URLSearchParams(qs)), page: '2' }),
      })
      expect(metadata.robots).toEqual({ index: false, follow: true })
      expect(metadata.alternates?.canonical).toBe('https://brightdesigns.band/arrangements')
    }
  )
})

describe('filtered show URLs', () => {
  it.each(['year=2025', 'includes=winds', 'parts=4', 'theme=space'])(
    '?%s is noindex with the base canonical',
    async (qs) => {
      const { generateMetadata } = await import('../../../app/shows/page')
      const metadata = await generateMetadata({
        searchParams: Promise.resolve({ ...Object.fromEntries(new URLSearchParams(qs)), page: '2' }),
      })
      expect(metadata.robots).toEqual({ index: false, follow: true })
      expect(metadata.alternates?.canonical).toBe('https://brightdesigns.band/shows')
    }
  )
})
