import { beforeAll, describe, expect, it, vi } from 'vitest'
import type { PGlite } from '@electric-sql/pglite'
import { arrangements } from '@/lib/database/schema'
import { ARRANGEMENTS_DEFAULT_ORDER } from '@/lib/services/arrangements'
import { createSearchDb } from './search-db'

/**
 * The /arrangements default order against a real Postgres with the real
 * migrations (pglite): the order is SQL, so a fake db cannot check it.
 */

vi.mock('next/cache', () => ({ unstable_cache: (fn: unknown) => fn }))
vi.mock('@/lib/database', () => ({ isDatabaseConfigured: () => true, db: {} }))

let client: PGlite
let db: Awaited<ReturnType<typeof createSearchDb>>['db']

beforeAll(async () => {
  ;({ client, db } = await createSearchDb())
  const rows: [number, string, boolean][] = [
    [1, 'Opener', false],
    [2, 'Opener', true],
    [3, 'Ballad', false],
    [4, 'Closer', true],
    [5, 'Ballad', false],
  ]
  for (const [id, title, featured] of rows) {
    await client.query('insert into arrangements (id, title, slug, featured) values ($1, $2, $3, $4)', [id, title, `part-${id}`, featured])
  }
}, 30_000)

const ordered = () =>
  db.select({ id: arrangements.id }).from(arrangements).orderBy(...ARRANGEMENTS_DEFAULT_ORDER).then((rows) => rows.map((r) => r.id))

describe('ARRANGEMENTS_DEFAULT_ORDER', () => {
  // Staff tick Featured in the part form; the catalog now honours it (#131).
  it('puts a featured arrangement before a non-featured one with the same title', async () => {
    const ids = await ordered()
    expect(ids.indexOf(2)).toBeLessThan(ids.indexOf(1))
  })

  it('lists featured parts first, then by title, then by id', async () => {
    expect(await ordered()).toEqual([4, 2, 3, 5, 1])
  })
})
