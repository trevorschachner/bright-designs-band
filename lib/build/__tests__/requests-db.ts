import { drizzle } from 'drizzle-orm/pglite'
import * as schema from '@/lib/database/schema'
import { createSearchDb, readMigration } from '@/lib/services/__tests__/search-db'

export const REQUESTS_MIGRATION = 'migrations/2026-12-23_show_requests.sql'
export const REQUESTS_ROLLBACK = 'migrations/2026-12-23_show_requests.rollback.sql'

/**
 * An in-memory Postgres (pglite) with the real schema plus the show-request
 * tables, and a drizzle client that knows the schema (so `db.query` and
 * `db.transaction` behave as in the app).
 */
export async function createRequestsDb() {
  const { client } = await createSearchDb()
  await client.exec(readMigration(REQUESTS_MIGRATION))
  return { client, db: drizzle(client, { schema }) }
}
