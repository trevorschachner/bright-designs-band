import { beforeAll, describe, expect, it, vi } from 'vitest'
import type { PGlite } from '@electric-sql/pglite'
import { drizzle } from 'drizzle-orm/pglite'
import * as schema from '@/lib/database/schema'
import { createSearchDb, readMigration } from './search-db'

/**
 * The /shows filters against a real Postgres with the real migrations
 * (pglite): each filter is SQL, so a fake db cannot check it.
 */

// `reads` records the arguments of each cached read: they are its cache key.
const { handle, reads } = vi.hoisted(() => ({ handle: { db: undefined as unknown }, reads: [] as string[] }))
vi.mock('next/cache', () => ({
  unstable_cache:
    (fn: (...args: unknown[]) => unknown, [key]: string[]) =>
    (...args: unknown[]) => {
      reads.push(`${key} ${JSON.stringify(args)}`)
      return fn(...args)
    },
}))
vi.mock('@/lib/database', () => ({
  isDatabaseConfigured: () => true,
  get db() {
    return handle.db
  },
}))

import { getShowFilterOptions } from '@/lib/services/shows'
import { parseShowsQuery, queryShows } from '@/lib/services/catalog'

let client: PGlite

beforeAll(async () => {
  ;({ client } = await createSearchDb())
  await client.exec(readMigration('migrations/2026-11-26_arrangements_perusal_score.sql'))
  await client.exec(readMigration('migrations/2026-11-23_show_popularity.sql'))
  handle.db = drizzle(client, { schema })
  // id, year, includes, number of parts
  const rows: [number, number | null, string | null, number][] = [
    [1, 2024, 'winds, percussion', 3],
    [2, 2025, 'winds, sound design', 4],
    [3, 2025, 'drill', 4],
    [4, null, null, 0],
  ]
  let part = 0
  for (const [id, year, includes, parts] of rows) {
    await client.query('insert into shows (id, title, slug, year, includes) values ($1, $2, $3, $4, $5)', [
      id, `Show ${id}`, `show-${id}`, year, includes,
    ])
    for (let i = 0; i < parts; i++) {
      part += 1
      await client.query('insert into arrangements (id, title, slug) values ($1, $2, $3)', [part, `Part ${part}`, `part-${part}`])
      await client.query('insert into show_arrangements (show_id, arrangement_id, order_index) values ($1, $2, $3)', [id, part, i])
    }
  }
  // id, name, kind, shows
  const tagRows: [number, string, string, number[]][] = [
    [1, 'Theme: Space', 'theme', [1, 2]],
    [2, 'Theme: Dark & Haunted', 'theme', [3]],
    [3, 'Theme: Unused', 'theme', []],
    // Not a theme, so not reachable through theme=.
    [4, 'Mood', 'mood', [4]],
  ]
  for (const [id, name, kind, showIds] of tagRows) {
    await client.query('insert into tags (id, name, kind) values ($1, $2, $3)', [id, name, kind])
    for (const showId of showIds) await client.query('insert into shows_to_tags (show_id, tag_id) values ($1, $2)', [showId, id])
  }
}, 30_000)

/** The ids a public URL lists, in id order, after checking the count agrees with the rows. */
async function idsFor(qs: string) {
  const page = await queryShows(parseShowsQuery(new URLSearchParams(qs)))
  expect(page.total).toBe(page.rows.length)
  return page.rows.map((r) => r.id).sort((a, b) => a - b)
}

describe('show catalog filters', () => {
  it('year= filters by year', async () => {
    expect(await idsFor('year=2025')).toEqual([2, 3])
    expect(await idsFor('year=2024,2025')).toEqual([1, 2, 3])
  })

  it('includes= keeps shows that include any chosen item', async () => {
    expect(await idsFor('includes=percussion')).toEqual([1])
    expect(await idsFor('includes=sound-design')).toEqual([2])
    expect(await idsFor('includes=percussion,drill')).toEqual([1, 3])
  })

  it('parts= filters by the number of parts', async () => {
    expect(await idsFor('parts=3')).toEqual([1])
    expect(await idsFor('parts=4')).toEqual([2, 3])
    expect(await idsFor('parts=3,4')).toEqual([1, 2, 3])
    expect(await idsFor('parts=4&includes=drill')).toEqual([3])
  })

  it('theme= filters by a theme tag, named without its prefix', async () => {
    expect(await idsFor('theme=space')).toEqual([1, 2])
    expect(await idsFor('theme=dark-haunted')).toEqual([3])
    expect(await idsFor('theme=space,dark-haunted')).toEqual([1, 2, 3])
  })

  it('ignores a theme that does not exist, and a tag that is not a theme', async () => {
    expect(await idsFor('theme=nope')).toEqual([1, 2, 3, 4])
    expect(await idsFor('theme=mood')).toEqual([1, 2, 3, 4])
    expect(await idsFor('theme=nope,space')).toEqual([1, 2])
  })

  it('offers only the years, includes, part counts and themes shows have', async () => {
    expect(await getShowFilterOptions()).toEqual({
      values: {
        showYear: ['2025', '2024'],
        // In SHOW_INCLUDES order.
        includes: ['winds', 'percussion', 'sound-design', 'drill'],
        parts: ['3', '4'],
        theme: ['dark-haunted', 'space'],
      },
      // Every theme tag, so a chosen one no show has can still be named and removed.
      themeLabels: { 'dark-haunted': 'Dark & Haunted', space: 'Space', unused: 'Unused' },
    })
  })

  it('keys a read on the themes that exist, so made-up ones add no cache entries', async () => {
    const keyFor = async (qs: string) => {
      reads.length = 0
      await queryShows(parseShowsQuery(new URLSearchParams(qs)))
      return reads.filter((r) => r.startsWith('shows-page'))
    }
    expect(await keyFor('theme=qzx')).toEqual(await keyFor(''))
    expect(await keyFor('theme=space,qzx')).toEqual(await keyFor('theme=space'))
    const legacy = [{ field: 'theme', operator: 'in', values: ['space', 'qzx', 'space'] }]
    expect(await keyFor(`filters=${encodeURIComponent(JSON.stringify(legacy))}`)).toEqual(await keyFor('theme=space'))
  })
})
