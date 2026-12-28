import { beforeAll, describe, expect, it, vi } from 'vitest'
import type { PGlite } from '@electric-sql/pglite'
import { drizzle } from 'drizzle-orm/pglite'
import * as schema from '@/lib/database/schema'
import { createSearchDb, readMigration } from './search-db'

/**
 * The /arrangements filters against a real Postgres with the real migrations
 * (pglite): each filter is SQL, so a fake db cannot check it.
 */

const { handle } = vi.hoisted(() => ({ handle: { db: undefined as unknown } }))
vi.mock('next/cache', () => ({ unstable_cache: (fn: unknown) => fn }))
vi.mock('@/lib/database', () => ({
  isDatabaseConfigured: () => true,
  get db() {
    return handle.db
  },
}))

import { getArrangementYears } from '@/lib/services/arrangements'
import { parseArrangementsQuery, queryArrangements } from '@/lib/services/catalog'

let client: PGlite

beforeAll(async () => {
  ;({ client } = await createSearchDb())
  await client.exec(readMigration('migrations/2026-11-26_arrangements_perusal_score.sql'))
  handle.db = drizzle(client, { schema })
  await client.query(`insert into shows (id, title, slug) values (1, 'A Show', 'a-show')`)
  // id, size, seconds, year
  const rows: [number, string | null, number | null, number | null][] = [
    [1, 'small', 89, 2024],
    [2, 'medium', 90, 2025],
    [3, 'large', 179, 2026],
    [4, 'large', 180, null],
    [5, null, null, 2025],
    // A stored 0 reads as no length (lib/display.ts).
    [6, null, 0, null],
  ]
  for (const [id, size, seconds, year] of rows) {
    await client.query(
      'insert into arrangements (id, title, slug, ensemble_size, duration_seconds, year) values ($1, $2, $3, $4, $5, $6)',
      [id, `Part ${id}`, `part-${id}`, size, seconds, year]
    )
  }
  for (const id of [1, 2]) {
    await client.query('insert into show_arrangements (show_id, arrangement_id, order_index) values (1, $1, $2)', [id, id])
  }
  // Public audio on 1; private audio on 2 and a public image on 3 do not count.
  const fileRows: [number, string, boolean][] = [
    [1, 'audio', true],
    [2, 'audio', false],
    [3, 'image', true],
  ]
  for (const [arrangementId, type, isPublic] of fileRows) {
    await client.query(
      `insert into files (file_name, original_name, file_type, file_size, mime_type, url, storage_path, arrangement_id, is_public)
       values ('f', 'f', $1, 1, 'x/y', 'https://cdn.example/f', 'f', $2, $3)`,
      [type, arrangementId, isPublic]
    )
  }
}, 30_000)

/** The ids a public URL lists, after checking the count agrees with the rows. */
async function idsFor(qs: string) {
  const page = await queryArrangements(parseArrangementsQuery(new URLSearchParams(qs)))
  expect(page.total).toBe(page.rows.length)
  return page.rows.map((r) => r.id)
}

describe('arrangement catalog filters', () => {
  it('size= filters by band size', async () => {
    expect(await idsFor('size=large')).toEqual([3, 4])
    expect(await idsFor('size=small,medium')).toEqual([1, 2])
  })

  // <1:30, 1:30–3, 3+. A part with no length is in no bucket.
  it('length= buckets the duration at 1:30 and 3:00', async () => {
    expect(await idsFor('length=under-90s')).toEqual([1])
    expect(await idsFor('length=90s-to-3m')).toEqual([2, 3])
    expect(await idsFor('length=over-3m')).toEqual([4])
    expect(await idsFor('length=under-90s,over-3m')).toEqual([1, 4])
  })

  it('audio=yes keeps parts with a public audio file', async () => {
    expect(await idsFor('audio=yes')).toEqual([1])
  })

  it('from= splits parts from a show and standalone parts', async () => {
    expect(await idsFor('from=show')).toEqual([1, 2])
    expect(await idsFor('from=standalone')).toEqual([3, 4, 5, 6])
    expect(await idsFor('from=show,standalone')).toEqual([1, 2, 3, 4, 5, 6])
  })

  it('year= filters by year', async () => {
    expect(await idsFor('year=2025')).toEqual([2, 5])
    expect(await idsFor('year=2024,2026')).toEqual([1, 3])
  })

  it('combines filters', async () => {
    expect(await idsFor('size=large&from=standalone&length=over-3m')).toEqual([4])
    expect(await idsFor('audio=yes&from=standalone')).toEqual([])
  })

  it('ignores unknown values', async () => {
    expect(await idsFor('size=huge&length=forever&audio=no&year=abc&from=x')).toEqual([1, 2, 3, 4, 5, 6])
  })

  it('sort=-year lists the newest first, parts with no year last', async () => {
    expect(await idsFor('sort=-year')).toEqual([3, 2, 5, 1, 4, 6])
  })

  it('lists the years parts have, newest first, for the Year chips', async () => {
    expect(await getArrangementYears()).toEqual([2026, 2025, 2024])
  })

  it('a bad number in filters= lists everything instead of failing the read', async () => {
    const bad = [{ field: 'year', operator: 'equals', value: 'abc' }, { field: 'durationSeconds', operator: 'equals', value: 99999999999 }]
    expect(await idsFor(`filters=${encodeURIComponent(JSON.stringify(bad))}`)).toEqual([1, 2, 3, 4, 5, 6])
  })
})
