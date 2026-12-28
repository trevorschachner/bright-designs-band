import type { ArrangementScene } from '@/lib/validation/enums'

/**
 * A catalog arrangement as the builder shows it: enough for a row, its play
 * button and the "from <show>" label. Read by lib/services/build-catalog.ts
 * and served by /api/build/catalog. Client-safe (types only).
 */
export type BuildArrangement = {
  id: number
  slug: string
  title: string
  scene: ArrangementScene | null
  durationSeconds: number | null
  composer: string | null
  /** First public audio file, through the media proxy; null when there is none. */
  audioUrl: string | null
  /** The show it was written for, when it has one. */
  showId: number | null
  showTitle: string | null
  showSlug: string | null
}

export type BuildShow = { id: number; slug: string; title: string; year: number | null; parts: number }

/** What /api/build/catalog answers. */
export type BuildCatalogResponse = {
  arrangements: BuildArrangement[]
  shows: BuildShow[]
  /** Nothing matched word for word; these are the closest spellings. */
  fuzzy: boolean
}

/** What /api/search answers, and what /search renders (#83). */
export type SiteSearchResponse = {
  query: string
  /** Nothing matched word for word; these are the closest spellings. */
  fuzzy: boolean
  arrangements: BuildArrangement[]
  shows: BuildShow[]
  /** Source pieces that matched, with the parts that arrange them. */
  pieces: { id: number; title: string; composer: string | null; arrangements: { slug: string; title: string }[] }[]
  collections: { slug: string; title: string }[]
}

export const siteSearchCount = (r: SiteSearchResponse) => r.arrangements.length + r.shows.length + r.collections.length
