/**
 * Perusal scores (#99): each part's private full score, set in the show
 * editor's Perusal score slot (setPerusalScore in lib/actions/files.ts).
 * Server-only and uncached: the path names a private object, and the one
 * caller that serves it (app/scores/[arrangementSlug]/route.ts, through
 * lib/scores/) stamps it first.
 */

import { and, asc, eq } from 'drizzle-orm'
import { db } from '@/lib/database'
import { arrangements, files, showArrangements, shows } from '@/lib/database/schema'
import { isDownloadRoute, privateStorageBucket, withRootPrefix } from '@/lib/storage'
import { createServiceClient } from '@/lib/utils/supabase/service'

export type ScorePart = {
  id: number
  slug: string
  title: string
  /** The shows the part is on, lowest id first; empty for a standalone part. */
  shows: { id: number; slug: string; title: string }[]
}

/** The part with exactly this slug, or null. Says nothing about whether it has a score. */
export async function getScorePart(slug: string): Promise<ScorePart | null> {
  const rows = await db
    .select({ id: arrangements.id, title: arrangements.title, show: { id: shows.id, slug: shows.slug, title: shows.title } })
    .from(arrangements)
    .leftJoin(showArrangements, eq(showArrangements.arrangementId, arrangements.id))
    .leftJoin(shows, eq(shows.id, showArrangements.showId))
    .where(eq(arrangements.slug, slug))
    .orderBy(asc(shows.id))
  if (rows.length === 0) return null
  const { id, title } = rows[0]
  return { id, slug, title, shows: rows.flatMap((row) => (row.show ? [row.show] : [])) }
}

/**
 * The object key (root prefix included) of the part's perusal score in the
 * private bucket (`privateStorageBucket()` in lib/storage.ts), or null when the
 * part has none. A slot file that is not a private-bucket row also gives null,
 * so a caller never serves a public object as a perusal score.
 */
export async function getPerusalScore(arrangementId: number): Promise<string | null> {
  const [row] = await db
    .select({ storagePath: files.storagePath, url: files.url })
    .from(arrangements)
    .innerJoin(files, eq(files.id, arrangements.perusalScoreFileId))
    .where(and(eq(arrangements.id, arrangementId), eq(files.isPublic, false)))
    .limit(1);
  if (!row || !isDownloadRoute(row.url)) return null;
  return withRootPrefix(row.storagePath);
}

/**
 * The unstamped original at a path from `getPerusalScore`. Throws when Storage
 * does not return it. Never send these bytes to a visitor: stamp them first
 * (lib/scores/stamp.ts).
 */
export async function readPerusalScore(path: string): Promise<Uint8Array> {
  const { data, error } = await createServiceClient().storage.from(privateStorageBucket()).download(path)
  if (error || !data) throw new Error(`Could not read the perusal score: ${error?.message ?? 'no data'}`)
  return new Uint8Array(await data.arrayBuffer())
}
