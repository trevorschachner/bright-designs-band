import { sql, type SQL } from 'drizzle-orm'
import { db } from '@/lib/database'
import { mediaProxyUrl } from '@/lib/media/public-url'
import { ARRANGEMENT_SCENES, type ArrangementScene } from '@/lib/validation/enums'
import type { CollectionConfig } from '@/lib/collections'
import type { BuildArrangement, BuildCatalogResponse, BuildShow, SiteSearchResponse } from '@/lib/build/types'
import { searchCatalog, type SearchResults, type SqlRunner } from './search'

/**
 * Catalog reads for the show builder (#84): the arrangements a director can
 * add, in the shape a builder row needs (lib/build/types.ts). Served by
 * /api/build/catalog and read again by the submit action, which trusts only
 * ids from the browser.
 *
 * Uncached: these answer a search box and a submit, and each is one small
 * indexed query. Public fields only.
 */

/** One row per arrangement: its first public audio file and the first show it is on. */
const SELECT_ARRANGEMENT = sql`
  select a.id, a.slug, a.title, a.scene, a.duration_seconds as "durationSeconds", a.composer,
    (select f.url from files f
      where f.arrangement_id = a.id and f.is_public = true and f.file_type = 'audio'
      order by f.display_order, f.created_at limit 1) as "audioUrl",
    sh.id as "showId", sh.title as "showTitle", sh.slug as "showSlug"
  from arrangements a
  left join lateral (
    select x.id, x.title, x.slug from show_arrangements sa join shows x on x.id = sa.show_id
    where sa.arrangement_id = a.id order by sa.order_index, x.id limit 1
  ) sh on true`

type Row = Omit<BuildArrangement, 'scene'> & { scene: string | null }

/** postgres-js returns the rows as an array; pglite as `{ rows }`. */
function rowsOf<T>(result: unknown): T[] {
  return (Array.isArray(result) ? result : (result as { rows: T[] }).rows) as T[]
}

const isScene = (value: string | null): value is ArrangementScene =>
  value !== null && (ARRANGEMENT_SCENES as readonly string[]).includes(value)

function toArrangement(row: Row): BuildArrangement {
  return {
    id: Number(row.id),
    slug: row.slug,
    title: row.title,
    scene: isScene(row.scene) ? row.scene : null,
    durationSeconds: row.durationSeconds === null ? null : Number(row.durationSeconds),
    composer: row.composer,
    audioUrl: row.audioUrl ? mediaProxyUrl(row.audioUrl) : null,
    showId: row.showId === null ? null : Number(row.showId),
    showTitle: row.showTitle,
    showSlug: row.showSlug,
  }
}

const list = (values: (number | string)[]): SQL => sql.join(values.map((value) => sql`${value}`), sql`, `)

/** The arrangements with these ids, in the order asked. Unknown ids are simply absent. */
export async function getBuildArrangementsByIds(ids: number[], database: SqlRunner = db): Promise<BuildArrangement[]> {
  const unique = [...new Set(ids)].filter((id) => Number.isInteger(id) && id > 0)
  if (unique.length === 0) return []
  const rows = rowsOf<Row>(await database.execute(sql`${SELECT_ARRANGEMENT} where a.id in (${list(unique)})`))
  const byId = new Map(rows.map((row) => [Number(row.id), toArrangement(row)]))
  return unique.flatMap((id) => (byId.has(id) ? [byId.get(id)!] : []))
}

/** A show's parts in show order, labelled with that show ("Use this whole show"). Null when there is no such show. */
export async function getBuildShowParts(
  showId: number,
  database: SqlRunner = db
): Promise<{ show: { id: number; title: string; slug: string }; parts: BuildArrangement[] } | null> {
  const [show] = rowsOf<{ id: number; title: string; slug: string }>(
    await database.execute(sql`select id, title, slug from shows where id = ${showId}`)
  )
  if (!show) return null
  const order = rowsOf<{ id: number }>(
    await database.execute(
      sql`select arrangement_id as id from show_arrangements where show_id = ${showId} order by order_index, arrangement_id`
    )
  )
  const parts = await getBuildArrangementsByIds(order.map((row) => Number(row.id)), database)
  const labelled = parts.map((part) => ({ ...part, showId: Number(show.id), showTitle: show.title, showSlug: show.slug }))
  return { show: { id: Number(show.id), title: show.title, slug: show.slug }, parts: labelled }
}

/**
 * Which of these arrangements are on which of these shows: `"<showId>:<arrangementId>"`
 * → the show's title, for the pairs that are real.
 */
export async function getShowMemberships(
  pairs: { showId: number; arrangementId: number }[],
  database: SqlRunner = db
): Promise<Map<string, string>> {
  if (pairs.length === 0) return new Map()
  const rows = rowsOf<{ showId: number; arrangementId: number; title: string }>(
    await database.execute(sql`
      select sa.show_id as "showId", sa.arrangement_id as "arrangementId", s.title
      from show_arrangements sa join shows s on s.id = sa.show_id
      where sa.show_id in (${list([...new Set(pairs.map((p) => p.showId))])})
        and sa.arrangement_id in (${list([...new Set(pairs.map((p) => p.arrangementId))])})`)
  )
  return new Map(rows.map((row) => [`${Number(row.showId)}:${Number(row.arrangementId)}`, row.title]))
}

const BROWSE_LIMIT = 40
const SEARCH_LIMIT = 20

/**
 * What the "Add from the catalog" drawer lists. With a query: the search
 * hits (parts, plus the parts that arrange a matching source piece) and the
 * matching shows. Without one: the catalog, featured parts first. `role`
 * narrows either to openers, ballads or closers.
 */
export async function browseBuildCatalog(
  { q = '', role = null }: { q?: string; role?: ArrangementScene | null },
  database: SqlRunner = db
): Promise<BuildCatalogResponse> {
  const query = q.trim().slice(0, 200)

  if (!query) {
    const where = role ? sql`where a.scene = ${role}` : sql``
    const rows = rowsOf<Row>(
      await database.execute(sql`${SELECT_ARRANGEMENT} ${where} order by a.featured desc, a.title, a.id limit ${BROWSE_LIMIT}`)
    )
    return { arrangements: rows.map(toArrangement), shows: [], fuzzy: false }
  }

  const hits = await searchCatalog(query, { database, limit: SEARCH_LIMIT, collections: [] })
  const { arrangements, shows } = await hydrateHits(hits, database)
  // A show with no parts has nothing to add.
  return {
    arrangements: role ? arrangements.filter((a) => a.scene === role) : arrangements,
    shows: shows.filter((s) => s.parts > 0),
    fuzzy: hits.fuzzy,
  }
}

/** Search hits as builder rows: parts first, then the parts behind each matching source piece, and each show with its part count. */
async function hydrateHits(
  hits: SearchResults,
  database: SqlRunner
): Promise<{ arrangements: BuildArrangement[]; shows: BuildShow[] }> {
  const slugs = [...new Set([...hits.arrangements.map((a) => a.slug), ...hits.pieces.flatMap((p) => p.arrangements.map((a) => a.slug))])]
  let arrangements: BuildArrangement[] = []
  if (slugs.length > 0) {
    const rows = rowsOf<Row>(await database.execute(sql`${SELECT_ARRANGEMENT} where a.slug in (${list(slugs)})`))
    const bySlug = new Map(rows.map((row) => [row.slug, toArrangement(row)]))
    arrangements = slugs.flatMap((slug) => (bySlug.has(slug) ? [bySlug.get(slug)!] : []))
  }

  let shows: BuildShow[] = []
  if (hits.shows.length > 0) {
    const counts = rowsOf<{ id: number; parts: number }>(
      await database.execute(sql`
        select show_id as id, count(*)::int as parts from show_arrangements
        where show_id in (${list(hits.shows.map((s) => s.id))}) group by show_id`)
    )
    const partsById = new Map(counts.map((row) => [Number(row.id), Number(row.parts)]))
    shows = hits.shows.map((s) => ({ id: s.id, slug: s.slug, title: s.title, year: s.year, parts: partsById.get(s.id) ?? 0 }))
  }
  return { arrangements, shows }
}

const SITE_SEARCH_LIMIT = 8

/**
 * Site search (the header palette, /search and /api/search, #83): the same
 * hits as the builder's drawer, as rows that can be played and added, plus
 * the source pieces that matched (so "Piazzolla" explains why a part is
 * listed) and the collections worth suggesting.
 */
export async function searchSite(
  q: string,
  { database = db, collections }: { database?: SqlRunner; collections?: CollectionConfig[] } = {}
): Promise<SiteSearchResponse> {
  const hits = await searchCatalog(q, { database, limit: SITE_SEARCH_LIMIT, collections })
  const { arrangements, shows } = await hydrateHits(hits, database)
  return {
    query: hits.query,
    fuzzy: hits.fuzzy,
    arrangements: arrangements.slice(0, SITE_SEARCH_LIMIT * 2),
    shows,
    pieces: hits.pieces.map((p) => ({ id: p.id, title: p.title, composer: p.composer, arrangements: p.arrangements ?? [] })),
    collections: hits.collections,
  }
}
