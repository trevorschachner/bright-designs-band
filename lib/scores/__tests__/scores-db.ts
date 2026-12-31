import { drizzle } from 'drizzle-orm/pglite'
import * as schema from '@/lib/database/schema'
import { createSearchDb, readMigration, seed } from '@/lib/services/__tests__/search-db'

export const VIEWS_MIGRATION = 'migrations/2026-12-26_perusal_score_views.sql'
export const VIEWS_ROLLBACK = 'migrations/2026-12-26_perusal_score_views.rollback.sql'

/**
 * An in-memory Postgres (pglite) with the perusal score slot and view tables,
 * and a catalog of 20 parts: "Part 1" to "Part 20" (`part-1`...), all on the
 * show "Starlight".
 */
export async function createScoresDb() {
  const { client } = await createSearchDb()
  for (const name of [
    'migrations/2026-11-26_arrangements_perusal_score.sql',
    'migrations/2026-11-27_drop_sample_score_url.sql',
    VIEWS_MIGRATION,
  ]) {
    await client.exec(readMigration(name))
  }
  await seed(client, {
    shows: [{ id: 7, title: 'Starlight' }],
    arrangements: Array.from({ length: 20 }, (_, i) => ({ id: i + 1, title: `Part ${i + 1}`, showId: 7 })),
  })
  return { client, db: drizzle(client, { schema }) }
}
