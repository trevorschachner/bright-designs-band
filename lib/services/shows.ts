/**
 * Show reads. Public reads are cached (see ./cache.ts and ./README.md); admin
 * reads (`...ForAdmin`) and the slug lookups used by invalidation are not.
 *
 * Error policy: every function throws on a database failure. Lookups return
 * null for "no such show", and pages turn that into notFound().
 */

import { db } from '@/lib/database';
import { mediaProxyUrl } from '@/lib/media/public-url';
import { shows, showsToTags, showArrangements, files, tags, slugRedirects } from '@/lib/database/schema';
import { and, desc, eq, exists, gte, ilike, inArray, ne, or, sql, count, type SQL } from 'drizzle-orm';
import { likePattern } from '@/lib/filters/admin-search';
import { buildTableQuery } from '@/lib/filters/table-query';
import type { FilterCondition, SortCondition } from '@/lib/filters/types';
import { toPublicUrl } from '@/lib/media/show-art';
import { TAGS } from '@/lib/cache-tags';
import { collections, matchesFilter } from '@/lib/collections';
import { cachedRead, toIso, REVALIDATE_SECONDS, SEARCH_REVALIDATE_SECONDS } from './cache';
import { SHOW_INCLUDE_PARAMS, type EnsembleSize } from '@/lib/validation/enums';
import { PG_UNDEFINED_TABLE, postgresCode } from '@/lib/database/errors';

// ---------------------------------------------------------------------------
// Shared shapes and helpers
// ---------------------------------------------------------------------------

import type { ShowDifficulty } from '@/lib/validation/enums';
export type { ShowDifficulty };
type TagRef = { id: number; name: string };

export type ShowSummary = {
  id: number;
  title: string;
  slug: string;
  description: string | null;
  year: number | null;
  difficulty: ShowDifficulty | null;
  duration: string | null;
  thumbnailUrl: string | null;
  graphicUrl: string | null;
  /** The first public image file: the art fallback (lib/media/show-art.ts). */
  imageUrl: string | null;
  featured: boolean;
  createdAt: string | null;
  showsToTags: { tag: TagRef }[];
  arrangements: { id: number; slug: string; title: string | null; scene: string | null }[];
};

/** The show's first public image file, the art fallback (lib/media/show-art.ts). */
const firstImage = () => ({
  columns: { url: true as const },
  where: and(eq(files.isPublic, true), eq(files.fileType, 'image')),
  orderBy: [files.displayOrder, files.id],
  limit: 1,
});

/** Every card read of shows selects exactly these columns. */
const SUMMARY_COLUMNS = {
  id: true,
  title: true,
  slug: true,
  description: true,
  year: true,
  difficulty: true,
  duration: true,
  thumbnailUrl: true,
  graphicUrl: true,
  featured: true,
  createdAt: true,
} as const;

/** Columns a public show detail exposes. No price: pricing is by conversation. */
export const SHOW_DETAIL_COLUMNS = {
  id: true,
  slug: true,
  title: true,
  description: true,
  year: true,
  difficulty: true,
  duration: true,
  programNotes: true,
  ensembleSize: true,
  includes: true,
  thumbnailUrl: true,
  graphicUrl: true,
  videoUrl: true,
  youtubeUrl: true,
  commissioned: true,
  programCoordinator: true,
  percussionArranger: true,
  soundDesigner: true,
  windArranger: true,
  drillWriter: true,
  featured: true,
  displayOrder: true,
  createdAt: true,
  updatedAt: true,
} as const;

const TAG_COLUMNS = { id: true, name: true } as const;

const withTags = { columns: {}, with: { tag: { columns: TAG_COLUMNS } } } as const;

/** Drops relation rows whose tag is gone and keeps the `{ tag }` envelope. */
function presentTags(rows: { tag: TagRef | null }[]): { tag: TagRef }[] {
  return rows.filter((r): r is { tag: TagRef } => Boolean(r.tag)).map((r) => ({ tag: { id: r.tag.id, name: r.tag.name } }));
}

/** The relations a show card needs: tags, arrangement titles, one fallback image. */
function summaryRelations() {
  return {
    showsToTags: withTags,
    showArrangements: {
      columns: {},
      orderBy: [showArrangements.orderIndex],
      with: { arrangement: { columns: { id: true, slug: true, title: true, scene: true } } },
    },
    files: firstImage(),
  };
}

type SummaryRow = {
  id: number;
  title: string;
  slug: string;
  description: string | null;
  year: number | null;
  difficulty: ShowDifficulty | null;
  duration: string | null;
  thumbnailUrl: string | null;
  graphicUrl: string | null;
  featured: boolean;
  createdAt: Date | string;
  showsToTags: { tag: TagRef | null }[];
  showArrangements: { arrangement: { id: number; slug: string; title: string | null; scene: string | null } | null }[];
  files: { url: string }[];
};

function toSummary(s: SummaryRow): ShowSummary {
  return {
    id: s.id,
    title: s.title,
    slug: s.slug,
    description: s.description,
    year: s.year,
    difficulty: s.difficulty,
    duration: s.duration,
    thumbnailUrl: toPublicUrl(s.thumbnailUrl),
    graphicUrl: toPublicUrl(s.graphicUrl),
    imageUrl: toPublicUrl(s.files?.[0]?.url),
    featured: s.featured,
    createdAt: toIso(s.createdAt),
    showsToTags: presentTags(s.showsToTags),
    arrangements: s.showArrangements
      .map((sa) => sa.arrangement)
      .filter((a): a is { id: number; slug: string; title: string | null; scene: string | null } => Boolean(a)),
  };
}

/** What a catalog card adds to a summary: the band size and the first part with public audio. */
export type ShowPreview = { src: string; title: string; arrangementId: number };
export type ShowCardExtras = {
  ensembleSize: EnsembleSize | null;
  /** The first part (in show order) with public audio, for the card's play button. */
  preview: ShowPreview | null;
};

/** A show's parts in order, each with its first public audio file: what the card's play button needs. */
function partsWithAudio() {
  return {
    columns: {},
    orderBy: [showArrangements.orderIndex],
    with: {
      arrangement: {
        columns: { id: true as const, slug: true as const, title: true as const, scene: true as const, durationSeconds: true as const },
        with: {
          files: {
            columns: { url: true as const },
            where: and(eq(files.isPublic, true), eq(files.fileType, 'audio')),
            orderBy: [files.displayOrder, files.createdAt],
            limit: 1,
          },
        },
      },
    },
  };
}

type PartWithAudio = { id: number; title: string | null; files?: { url: string }[] } | null;

/** The first part with audio, as a playable preview. Audio plays from our own domain; see mediaProxyUrl. */
function previewOf(parts: PartWithAudio[], showTitle: string): ShowPreview | null {
  const part = parts.find((a) => a?.files?.[0]);
  const audio = part?.files?.[0];
  return part && audio ? { src: mediaProxyUrl(audio.url), title: part.title || showTitle, arrangementId: part.id } : null;
}

/**
 * `shows.duration` is text ("7:30", "10:00"), so ordering the column sorts
 * "10:00" before "7:30". This is the length in seconds for an `m:ss` value
 * and null for anything else, so Shortest / Longest sort by real length and
 * blanks or odd values go last.
 */
export const SHOW_DURATION_SECONDS = sql`(case when trim(${shows.duration}) ~ '^[0-9]+:[0-5][0-9]$' then split_part(trim(${shows.duration}), ':', 1)::int * 60 + split_part(trim(${shows.duration}), ':', 2)::int end)`;

/** A free-text search also matches the show's tag names ("small band" finds the Small Band tag). */
const searchTagNames = (pattern: string) =>
  exists(
    db
      .select({ one: sql`1` })
      .from(showsToTags)
      .innerJoin(tags, eq(tags.id, showsToTags.tagId))
      .where(and(eq(showsToTags.showId, shows.id), ilike(tags.name, pattern)))
  );

/** Card and list reads join arrangements and tags, so they carry those tags too. */
const LIST_TAGS = () => [TAGS.shows, TAGS.arrangements, TAGS.tags];

async function fetchRelatedShows(showId: number, difficulty: ShowDifficulty | null, tagNames: string[]): Promise<ShowSummary[]> {
  const themes = new Set(tagNames.filter((t) => t.startsWith('Theme: ')));
  // Rank from a light read of the whole catalog (id, difficulty, tag names;
  // no cap, which hid the oldest shows), then load card data for the top 3.
  const candidates = (await db.query.shows.findMany({
    columns: { id: true, difficulty: true },
    where: ne(shows.id, showId),
    orderBy: [desc(shows.createdAt)],
    with: { showsToTags: { columns: {}, with: { tag: { columns: { name: true } } } } },
  })) as { id: number; difficulty: ShowDifficulty | null; showsToTags: { tag: { name: string } | null }[] }[];
  // Score: 2 per shared theme tag, 1 for the same difficulty. Candidates arrive
  // newest first and the sort is stable, so date only breaks ties.
  const top = candidates
    .map((c) => ({
      id: c.id,
      score:
        2 * c.showsToTags.filter((r) => r.tag && themes.has(r.tag.name)).length +
        (difficulty && c.difficulty === difficulty ? 1 : 0),
    }))
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, 3)
    .map((x) => x.id);
  if (top.length === 0) return [];

  const rows = await db.query.shows.findMany({
    columns: SUMMARY_COLUMNS,
    where: inArray(shows.id, top),
    with: summaryRelations(),
  });
  const byId = new Map((rows as SummaryRow[]).map((r) => [r.id, toSummary(r)]));
  return top.flatMap((id) => byId.get(id) ?? []);
}

/** Up to 3 shows to link from a show page, ranked by shared theme tags (x2) plus same difficulty; newest wins ties. */
export const getRelatedShows = cachedRead('related-shows-v4', fetchRelatedShows, {
  tags: LIST_TAGS,
  atBuildWithoutDb: [] as ShowSummary[],
});

// ---------------------------------------------------------------------------
// Home page and collections
// ---------------------------------------------------------------------------

/** A featured card: the summary plus the first part with public audio, for its play button. */
export type FeaturedShow = ShowSummary & {
  preview: { src: string; title: string; arrangementId: number } | null;
};

type FeaturedRow = Omit<SummaryRow, 'showArrangements'> & {
  showArrangements: {
    arrangement: (NonNullable<SummaryRow['showArrangements'][number]['arrangement']> & { files?: { url: string }[] }) | null;
  }[];
};

async function fetchFeaturedShows(): Promise<FeaturedShow[]> {
  const relations = summaryRelations();
  const rows = await db.query.shows.findMany({
    columns: SUMMARY_COLUMNS,
    where: eq(shows.featured, true),
    // Ends in id so ties at the six-row cap always fall the same way.
    orderBy: [desc(shows.popularity), desc(shows.createdAt), desc(shows.id)],
    limit: 6,
    with: {
      ...relations,
      showArrangements: {
        ...relations.showArrangements,
        with: {
          arrangement: {
            columns: { id: true, slug: true, title: true, scene: true },
            with: {
              files: {
                columns: { url: true },
                where: and(eq(files.isPublic, true), eq(files.fileType, 'audio')),
                orderBy: [files.displayOrder, files.createdAt],
                limit: 1,
              },
            },
          },
        },
      },
    },
  });
  return (rows as FeaturedRow[]).map((row) => {
    const part = row.showArrangements.map((sa) => sa.arrangement).find((a) => a?.files?.[0]);
    const audio = part?.files?.[0];
    return {
      ...toSummary(row),
      // Audio plays from our own domain; see mediaProxyUrl.
      preview: part && audio ? { src: mediaProxyUrl(audio.url), title: part.title || row.title, arrangementId: part.id } : null,
    };
  });
}

/**
 * Whatever is featured, most popular first (then newest), at most six. An empty list is a real
 * answer (nothing featured), and the home page renders its fallback copy.
 */
export const getFeaturedShows = cachedRead('featured-shows-v8', fetchFeaturedShows, {
  tags: LIST_TAGS,
  atBuildWithoutDb: [] as FeaturedShow[],
});

export type ShowFilter = { difficulty?: ShowDifficulty; tags?: string[]; yearMin?: number };

/** The where clause for a collection filter (difficulty, minimum year, all-of tag names). */
function collectionWhere(filter: ShowFilter): SQL | undefined {
  const conditions: SQL[] = [];
  if (filter.difficulty) conditions.push(eq(shows.difficulty, filter.difficulty));
  if (filter.yearMin) conditions.push(gte(shows.year, filter.yearMin));
  // All-of: one exists subquery per tag.
  for (const tagName of filter.tags ?? []) {
    conditions.push(
      exists(
        db
          .select({ one: sql`1` })
          .from(showsToTags)
          .innerJoin(tags, eq(tags.id, showsToTags.tagId))
          .where(and(eq(showsToTags.showId, shows.id), eq(tags.name, tagName)))
      )
    );
  }
  return conditions.length > 0 ? and(...conditions) : undefined;
}

/**
 * A collection's order: newest year first, then newest added, then id so the
 * 60-row cap and the index's three covers cut at the same rows every time.
 */
const COLLECTION_ORDER = () => [sql`${shows.year} desc nulls last`, desc(shows.createdAt), desc(shows.id)];

async function fetchShowsByFilter(filter: ShowFilter): Promise<(ShowSummary & ShowCardExtras)[]> {
  const rows = await db.query.shows.findMany({
    columns: { ...SUMMARY_COLUMNS, ensembleSize: true },
    where: collectionWhere(filter),
    orderBy: COLLECTION_ORDER(),
    limit: 60,
    with: { ...summaryRelations(), showArrangements: partsWithAudio() },
  });
  type Row = SummaryRow & {
    ensembleSize: EnsembleSize | null;
    showArrangements: { arrangement: (NonNullable<PartWithAudio> & { slug: string; scene: string | null }) | null }[];
  };
  return (rows as unknown as Row[]).map((row) => ({
    ...toSummary(row),
    ensembleSize: row.ensembleSize ?? null,
    preview: previewOf(row.showArrangements.map((sa) => sa.arrangement), row.title),
  }));
}

/** Shows for a collection landing page (difficulty, all-of tag names, minimum year). */
export const getShowsByFilter = cachedRead('collection-shows-v6', fetchShowsByFilter, {
  tags: LIST_TAGS,
  atBuildWithoutDb: [] as (ShowSummary & ShowCardExtras)[],
});

/**
 * The first three covers of a collection, in the collection page's order,
 * for the /collections index. Art columns and one image file only: no tags,
 * parts or audio, and three rows, not the page's sixty.
 */
async function fetchCollectionCovers(filter: ShowFilter): Promise<{ id: number; art: string }[]> {
  const rows = await db.query.shows.findMany({
    columns: { id: true, graphicUrl: true, thumbnailUrl: true },
    where: collectionWhere(filter),
    orderBy: COLLECTION_ORDER(),
    limit: 3,
    with: { files: firstImage() },
  });
  return rows
    .map((r) => ({
      id: r.id,
      art: toPublicUrl(r.graphicUrl) ?? toPublicUrl(r.thumbnailUrl) ?? toPublicUrl(r.files?.[0]?.url),
    }))
    .filter((c): c is { id: number; art: string } => Boolean(c.art));
}

export const getCollectionCovers = cachedRead('collection-covers-v1', fetchCollectionCovers, {
  tags: LIST_TAGS,
  atBuildWithoutDb: [] as { id: number; art: string }[],
});

async function fetchCollectionCounts(): Promise<Record<string, number>> {
  const rows = await db.query.shows.findMany({
    columns: { difficulty: true, year: true },
    with: { showsToTags: { with: { tag: { columns: { name: true } } } } },
  });
  const facts = rows.map((r) => ({
    difficulty: r.difficulty as string | null,
    year: r.year,
    tagNames: r.showsToTags.map((t) => t.tag?.name).filter((n): n is string => Boolean(n)),
  }));
  const counts: Record<string, number> = {};
  for (const c of collections) counts[c.slug] = facts.filter((f) => matchesFilter(f, c.filter)).length;
  return counts;
}

/** How many shows each collection holds, by slug. Drives which collection pages are published. */
export const getCollectionCounts = cachedRead('collection-counts-v1', fetchCollectionCounts, {
  tags: () => [TAGS.shows, TAGS.tags],
  atBuildWithoutDb: {} as Record<string, number>,
});

// ---------------------------------------------------------------------------
// /api/shows (catalog list)
// ---------------------------------------------------------------------------

export interface ShowsPageParams {
  search?: string;
  conditions: FilterCondition[];
  sort: SortCondition[];
  page: number;
  limit: number;
  featured?: boolean;
}

export type ShowListItem = {
  id: number;
  slug: string;
  title: string;
  description: string | null;
  year: number | null;
  difficulty: ShowDifficulty | null;
  duration: string | null;
  thumbnailUrl: string | null;
  graphicUrl: string | null;
  /** The first public image file: the art fallback (lib/media/show-art.ts). */
  imageUrl: string | null;
  featured: boolean;
  displayOrder: number;
  createdAt: string | null;
  arrangements: {
    id: number;
    slug: string;
    title: string;
    scene: string | null;
    durationSeconds: number | null;
  }[];
  showsToTags: { tag: TagRef }[];
  ensembleSize: EnsembleSize | null;
  /** The first part with public audio, for the card's play button. */
  preview: ShowPreview | null;
};

/** The admin table's row: the public item plus `price`, which is never public. */
export type AdminShowListItem = ShowListItem & { price: number | null };

/**
 * The catalog's order when no sort is picked: newest year first, and within a
 * year the featured shows lead. Shows without a year go last. Then the manual
 * `displayOrder`, then `popularity` (most shows share displayOrder 0, so this
 * is what usually decides), then `createdAt` and `id` so paging is stable.
 */
export const SHOWS_DEFAULT_ORDER: SQL[] = [
  sql`${shows.year} desc nulls last`,
  desc(shows.featured),
  sql`${shows.displayOrder} asc`,
  desc(shows.popularity),
  desc(shows.createdAt),
  desc(shows.id),
];

/** How many parts a show has. */
const partCount = () =>
  db.select({ n: count() }).from(showArrangements).where(eq(showArrangements.showId, shows.id));

/** A theme tag as `theme=` spells it: "Theme: Dark & Haunted" is `dark-haunted`. */
const THEME_SLUG = sql<string>`trim(both '-' from regexp_replace(lower(regexp_replace(${tags.name}, '^Theme: ', '')), '[^a-z0-9]+', '-', 'g'))`;

/** The catalog filters no one column answers (SHOWS_FILTER_FIELDS `virtual`). */
const VIRTUAL_FILTERS: Record<string, (values: string[]) => SQL | undefined> = {
  showYear: (values) => inArray(shows.year, values.map(Number)),
  parts: (values) => inArray(sql`(${partCount()})`, values.map(Number)),
  // `queryShows` has already dropped slugs that name no theme.
  theme: (values) =>
    exists(
      db
        .select({ one: sql`1` })
        .from(showsToTags)
        .innerJoin(tags, eq(tags.id, showsToTags.tagId))
        .where(and(eq(showsToTags.showId, shows.id), eq(tags.kind, 'theme'), inArray(THEME_SLUG, values)))
    ),
  // `includes` is stored as "winds, sound design"; any chosen item matches.
  includes: (values) =>
    or(...values.map((v) => sql`${v.replace(/-/g, ' ')} = any(regexp_split_to_array(trim(${shows.includes}), '\\s*,\\s*'))`)),
};

/**
 * One page of the catalog. Throws UnknownFilterFieldError for a filter naming
 * a field shows does not have; the route turns that into a 400. `price` is
 * selected only for the admin read: the public projection never contains it.
 */
async function fetchShowsRows(
  params: ShowsPageParams,
  includePrice: boolean,
  titleQuery?: string
): Promise<{ data: (ShowListItem | AdminShowListItem)[]; total: number }> {
  const { search, conditions, sort, page, limit, featured } = params;
  const offset = (page - 1) * limit;

  const { where, orderBy } = buildTableQuery(
    shows,
    { search, conditions, sort },
    {
      searchable: ['title', 'description'],
      searchAlso: [searchTagNames],
      sortExpressions: { duration: SHOW_DURATION_SECONDS },
      relations: {
        tags: (tagIds) =>
          exists(
            db
              .select({ one: sql`1` })
              .from(showsToTags)
              .where(and(eq(showsToTags.showId, shows.id), inArray(showsToTags.tagId, tagIds)))
          ),
      },
      virtual: VIRTUAL_FILTERS,
      extra: [
        ...(featured ? [eq(shows.featured, true)] : []),
        ...(titleQuery ? [ilike(shows.title, likePattern(titleQuery))] : []),
      ],
      defaultOrderBy: SHOWS_DEFAULT_ORDER,
    }
  );

  const countQuery = db.select({ count: count() }).from(shows);
  const [totalResult, rows] = await Promise.all([
    where ? countQuery.where(where) : countQuery,
    db.query.shows.findMany({
      limit,
      offset,
      where,
      orderBy,
      columns: {
        id: true, slug: true, title: true, description: true, year: true,
        difficulty: true, duration: true, price: includePrice, graphicUrl: true,
        thumbnailUrl: true, featured: true, displayOrder: true, createdAt: true, ensembleSize: true,
      },
      with: {
        files: firstImage(),
        showsToTags: withTags,
        showArrangements: partsWithAudio(),
      },
    }),
  ]);

  const data = rows.map((r): ShowListItem | AdminShowListItem => {
    const item: ShowListItem = {
      id: r.id,
      slug: r.slug,
      title: r.title,
      description: r.description,
      year: r.year,
      difficulty: r.difficulty,
      duration: r.duration,
      thumbnailUrl: toPublicUrl(r.thumbnailUrl),
      graphicUrl: toPublicUrl(r.graphicUrl),
      imageUrl: toPublicUrl(r.files?.[0]?.url),
      featured: !!r.featured,
      displayOrder: r.displayOrder ?? 0,
      createdAt: toIso(r.createdAt),
      arrangements: (r.showArrangements || [])
        .map((sa) => sa.arrangement)
        .filter((a): a is NonNullable<typeof a> => Boolean(a))
        .map(({ id, slug, title, scene, durationSeconds }) => ({ id, slug, title, scene, durationSeconds })),
      showsToTags: presentTags(r.showsToTags || []),
      ensembleSize: (r.ensembleSize as EnsembleSize | null) ?? null,
      preview: previewOf((r.showArrangements || []).map((sa) => sa.arrangement), r.title),
    };
    if (!includePrice) return item;
    const price = (r as { price?: string | null }).price;
    return { ...item, price: price ? Number(price) : null };
  });

  return { data, total: Number(totalResult[0]?.count ?? 0) };
}

/** The public page: no `price` is selected, so none can reach a response. */
async function fetchShowsPage(params: ShowsPageParams): Promise<{ data: ShowListItem[]; total: number }> {
  return fetchShowsRows(params, false);
}

/**
 * Cached per serialised params. Call it through lib/services/catalog.ts
 * (`queryShows`), which bounds and canonicalises the params first. A searched
 * page lives 5 minutes instead of an hour: free text is the one input with a
 * long tail of one-off values.
 */
export const getShowsPage = cachedRead('shows-page-v7', fetchShowsPage, {
  tags: LIST_TAGS,
  atBuildWithoutDb: { data: [] as ShowListItem[], total: 0 },
  revalidate: (params) => (params.search ? SEARCH_REVALIDATE_SECONDS : REVALIDATE_SECONDS),
});

export type ShowFilterOptions = {
  /** The values at least one show has, by filter field key. */
  values: { showYear: string[]; includes: string[]; parts: string[]; theme: string[] };
  themeLabels: Record<string, string>;
};

async function fetchShowFilterOptions(): Promise<ShowFilterOptions> {
  const [rows, counts, themes] = await Promise.all([
    db.select({ year: shows.year, includes: shows.includes }).from(shows),
    db.select({ n: count() }).from(showArrangements).groupBy(showArrangements.showId),
    db
      .select({
        value: THEME_SLUG,
        name: tags.name,
        used: sql<boolean>`exists (select 1 from shows_to_tags st where st.tag_id = tags.id)`,
      })
      .from(tags)
      .where(eq(tags.kind, 'theme'))
      .orderBy(tags.name),
  ]);
  const has = new Set(rows.flatMap((r) => (r.includes ?? '').split(',').map((item) => item.trim().replace(/ /g, '-'))));
  const numbers = (list: (number | null)[]) => [...new Set(list.filter((n): n is number => n !== null))];
  return {
    values: {
      showYear: numbers(rows.map((r) => r.year)).sort((a, b) => b - a).map(String),
      includes: SHOW_INCLUDE_PARAMS.filter((v) => has.has(v)),
      parts: numbers(counts.map((r) => Number(r.n))).sort((a, b) => a - b).map(String),
      theme: [...new Set(themes.filter((t) => t.used).map((t) => t.value))],
    },
    themeLabels: Object.fromEntries(themes.map((t) => [t.value, t.name.replace(/^Theme: /, '')])),
  };
}

/** What the `/shows` sidebar offers for the filters whose values come from the data. */
export const getShowFilterOptions = cachedRead('show-filter-options-v1', fetchShowFilterOptions, {
  tags: LIST_TAGS,
  atBuildWithoutDb: { values: { showYear: [], includes: [], parts: [], theme: [] }, themeLabels: {} } as ShowFilterOptions,
});

/**
 * The same page, uncached and with `price`, for the admin shows table. `q` is
 * the table's title search (`ilike`); the public page has no such parameter.
 */
export function getShowsPageForAdmin(params: ShowsPageParams & { q?: string }) {
  const { q, ...page } = params;
  return fetchShowsRows(page, true, q) as Promise<{ data: AdminShowListItem[]; total: number }>;
}

// ---------------------------------------------------------------------------
// Show detail page (/shows/[slug]) and its OG image
// ---------------------------------------------------------------------------

export type ShowDetailRow = {
  id: number;
  slug: string;
  title: string;
  description: string | null;
  year: number | null;
  difficulty: ShowDifficulty | null;
  duration: string | null;
  programNotes: string | null;
  ensembleSize: EnsembleSize | null;
  includes: string | null;
  thumbnailUrl: string | null;
  graphicUrl: string | null;
  videoUrl: string | null;
  youtubeUrl: string | null;
  commissioned: string | null;
  programCoordinator: string | null;
  percussionArranger: string | null;
  soundDesigner: string | null;
  windArranger: string | null;
  drillWriter: string | null;
  featured: boolean;
  displayOrder: number;
  createdAt: string | null;
  updatedAt: string | null;
};

export type ShowWithTags = {
  show: ShowDetailRow;
  showsToTags: { tag: TagRef }[];
};

async function findShowWithTags(where: SQL): Promise<ShowWithTags | null> {
  const row = await db.query.shows.findFirst({
    columns: SHOW_DETAIL_COLUMNS,
    where,
    with: { showsToTags: withTags },
  });
  if (!row) return null;
  const { showsToTags: tagRelations, ...rest } = row;
  return {
    show: { ...rest, createdAt: toIso(rest.createdAt), updatedAt: toIso(rest.updatedAt) },
    showsToTags: presentTags(tagRelations),
  };
}

/**
 * A show by its exact slug. Null when nothing matches. There is no fuzzy
 * fallback: slugs are stored in canonical form (lib/slug.ts, enforced by
 * lib/validation/shows.ts and the unique index from
 * drizzle/migrations/2026-10-07_shows_slug_unique.sql), and old numeric
 * `/shows/<id>` links are redirected by proxy.ts before they reach the page.
 */
async function fetchShowBySlug(slug: string): Promise<ShowWithTags | null> {
  return findShowWithTags(eq(shows.slug, slug));
}

export const getShowBySlug = cachedRead('show-by-slug-v4', fetchShowBySlug, {
  tags: () => [TAGS.shows, TAGS.tags],
  atBuildWithoutDb: null as ShowWithTags | null,
});

let warnedMissingRedirectTable = false;

async function fetchSlugRedirect(oldSlug: string): Promise<string | null> {
  let row: { slug: string } | undefined;
  try {
    [row] = await db
      .select({ slug: shows.slug })
      .from(slugRedirects)
      .innerJoin(shows, eq(shows.id, slugRedirects.showId))
      .where(eq(slugRedirects.oldSlug, oldSlug))
      .limit(1);
  } catch (error) {
    // The one tolerated failure in this file (README rule 4): before
    // drizzle/0003 is applied the table does not exist, and a public miss
    // must still 404, not error. Logged once per process. Anything else throws.
    if (postgresCode(error) !== PG_UNDEFINED_TABLE) throw error;
    if (!warnedMissingRedirectTable) {
      warnedMissingRedirectTable = true;
      console.error('[getSlugRedirect] slug_redirects does not exist; apply drizzle/0003. Treating as no redirect.');
    }
    return null;
  }
  // Never redirect a slug to itself (a loop); lib/actions/shows.ts deletes a
  // redirect row when a show claims its slug, so this is belt and braces.
  return row && row.slug !== oldSlug ? row.slug : null;
}

/**
 * The current slug of the show that used to live at `oldSlug`, or null.
 * Rows are written by lib/actions/shows.ts `updateShow` on a slug change.
 * Joined to `shows`, so a show renamed twice redirects straight to its latest
 * slug. Tagged `shows`: every show write (invalidateShow) expires it.
 */
export const getSlugRedirect = cachedRead('slug-redirect-v1', fetchSlugRedirect, {
  tags: () => [TAGS.shows],
  atBuildWithoutDb: null as string | null,
});

export type ShowArrangementFile = {
  id: number;
  fileName: string;
  originalName: string;
  fileType: string;
  fileSize: number;
  mimeType: string;
  url: string;
  storagePath: string;
  isPublic: boolean;
  description: string | null;
  displayOrder: number;
};

export type ShowArrangement = {
  id: number;
  slug: string;
  title: string;
  scene: string | null;
  composer: string | null;
  arranger: string | null;
  grade: string | null;
  year: number | null;
  durationSeconds: number | null;
  description: string;
  percussionArranger: string | null;
  ensembleSize: string | null;
  youtubeUrl: string | null;
  commissioned: string | null;
  orderIndex: number;
  files: ShowArrangementFile[];
  audioUrl: string | null;
};

/** A show's arrangements in show order, each with its public files, in one query. */
async function fetchShowArrangements(showId: number): Promise<ShowArrangement[]> {
  const result = await db.execute(sql`
    SELECT
      a.id as arrangement_id,
      a.slug as arrangement_slug,
      a.title as arrangement_title,
      a.scene,
      a.composer,
      a.arranger,
      a.grade,
      a.year as arrangement_year,
      a.duration_seconds,
      a.description as arrangement_description,
      a.percussion_arranger,
      a.ensemble_size,
      a.youtube_url as arrangement_youtube_url,
      a.commissioned as arrangement_commissioned,
      sa.order_index,
      f.id as file_id,
      f.file_name,
      f.original_name,
      f.file_type,
      f.file_size,
      f.mime_type,
      f.url as file_url,
      f.storage_path,
      f.is_public,
      f.description as file_description,
      f.display_order as file_display_order
    FROM show_arrangements sa
    INNER JOIN arrangements a ON sa.arrangement_id = a.id
    LEFT JOIN files f ON f.arrangement_id = a.id AND f.is_public = true
    WHERE sa.show_id = ${showId}
    ORDER BY sa.order_index, f.display_order
  `);

  const rows = (Array.isArray(result) ? result : ((result as { rows?: unknown[] }).rows ?? [])) as Record<string, any>[];
  const byId = new Map<number, ShowArrangement>();

  for (const row of rows) {
    const arrId = Number(row.arrangement_id);
    let arrangement = byId.get(arrId);
    if (!arrangement) {
      arrangement = {
        id: arrId,
        slug: row.arrangement_slug,
        title: row.arrangement_title,
        scene: row.scene ?? null,
        composer: row.composer ?? null,
        arranger: row.arranger ?? null,
        grade: row.grade ?? null,
        year: row.arrangement_year ?? null,
        durationSeconds: row.duration_seconds ?? null,
        description: row.arrangement_description || '',
        percussionArranger: row.percussion_arranger ?? null,
        ensembleSize: row.ensemble_size ?? null,
        youtubeUrl: row.arrangement_youtube_url ?? null,
        commissioned: row.arrangement_commissioned ?? null,
        orderIndex: row.order_index ?? 0,
        files: [],
        audioUrl: null,
      };
      byId.set(arrId, arrangement);
    }
    if (row.file_id) {
      arrangement.files.push({
        id: Number(row.file_id),
        fileName: row.file_name,
        originalName: row.original_name,
        fileType: row.file_type,
        fileSize: row.file_size,
        mimeType: row.mime_type,
        url: row.file_url,
        storagePath: row.storage_path,
        isPublic: row.is_public,
        description: row.file_description ?? null,
        displayOrder: row.file_display_order ?? 0,
      });
    }
  }

  return Array.from(byId.values()).map((arr) => ({
    ...arr,
    audioUrl: (() => {
      const url = arr.files.find((f) => f.fileType === 'audio')?.url
      return url ? mediaProxyUrl(url) : null
    })(),
  }));
}

export const getShowArrangements = cachedRead('show-arrangements-v4', fetchShowArrangements, {
  tags: (showId) => [TAGS.shows, TAGS.show(showId), TAGS.arrangements],
  atBuildWithoutDb: [] as ShowArrangement[],
});

export type PublicFile = {
  id: number;
  fileName: string;
  originalName: string;
  fileType: string;
  url: string;
  isPublic: boolean;
  description: string | null;
  displayOrder: number;
};

/** The columns a public page may show for a file. Never storage internals. */
export const PUBLIC_FILE_COLUMNS = {
  id: files.id,
  fileName: files.fileName,
  originalName: files.originalName,
  fileType: files.fileType,
  url: files.url,
  isPublic: files.isPublic,
  description: files.description,
  displayOrder: files.displayOrder,
};

async function fetchPublicShowFiles(showId: number): Promise<PublicFile[]> {
  return db
    .select(PUBLIC_FILE_COLUMNS)
    .from(files)
    .where(and(eq(files.showId, showId), eq(files.isPublic, true)))
    .orderBy(files.displayOrder, files.id);
}

/** A show's own public files (its art), in display order. */
export const getPublicShowFiles = cachedRead('show-public-files-v2', fetchPublicShowFiles, {
  tags: (showId) => [TAGS.shows, TAGS.show(showId)],
  atBuildWithoutDb: [] as PublicFile[],
});

async function fetchAllShowSlugs(): Promise<string[]> {
  const rows = await db.select({ slug: shows.slug }).from(shows);
  return rows.map((r) => r.slug).filter(Boolean);
}

/** Every show slug, for generateStaticParams. */
export const getAllShowSlugs = cachedRead('show-slugs-v1', fetchAllShowSlugs, {
  tags: () => [TAGS.shows],
  atBuildWithoutDb: [] as string[],
});

export type ShowIndexEntry = {
  slug: string;
  title: string;
  description: string | null;
  year: number | null;
  difficulty: ShowDifficulty | null;
  programNotes: string | null;
};

async function fetchShowIndex(): Promise<ShowIndexEntry[]> {
  const rows = await db
    .select({
      slug: shows.slug,
      title: shows.title,
      description: shows.description,
      year: shows.year,
      difficulty: shows.difficulty,
      programNotes: shows.programNotes,
    })
    .from(shows)
    .orderBy(desc(shows.year), shows.title);
  return rows.filter((r) => r.slug);
}

/** Every show's title, year, difficulty and description, for /llms.txt and /llms-full.txt. */
export const getShowIndex = cachedRead('show-index-v2', fetchShowIndex, {
  tags: () => [TAGS.shows],
  atBuildWithoutDb: [] as ShowIndexEntry[],
});

// ---------------------------------------------------------------------------
// /api/shows/[id]
// ---------------------------------------------------------------------------

export type ShowApiDetail = ShowDetailRow & {
  showsToTags: { tag: TagRef }[];
  arrangements: Record<string, unknown>[];
};

/**
 * A route id is either a numeric primary key or an exact slug. There is no
 * fuzzy fallback: the old `slug LIKE '<id>-%'` match could resolve to, and then
 * update, a different show. All digits means id, so a slug that starts with a
 * number (`1984-show`) is still looked up as a slug.
 */
export function showWhere(id: string): SQL {
  return /^\d+$/.test(id) ? eq(shows.id, Number(id)) : eq(shows.slug, id);
}

async function fetchShowForApi(id: string): Promise<ShowApiDetail | null> {
  const show = await db.query.shows.findFirst({
    where: showWhere(id),
    columns: SHOW_DETAIL_COLUMNS,
    with: {
      showsToTags: withTags,
      showArrangements: {
        columns: {},
        orderBy: [showArrangements.orderIndex],
        with: {
          arrangement: {
            columns: {
              id: true, title: true, composer: true, arranger: true, percussionArranger: true,
              description: true, grade: true, year: true, durationSeconds: true, scene: true,
              ensembleSize: true, youtubeUrl: true, commissioned: true,
              displayOrder: true,
            },
            with: { arrangementsToTags: withTags },
          },
        },
      },
    },
  });
  if (!show) return null;

  const { showArrangements: sa, showsToTags: st, ...rest } = show;
  return {
    ...rest,
    createdAt: toIso(rest.createdAt),
    updatedAt: toIso(rest.updatedAt),
    showsToTags: presentTags(st),
    arrangements: sa
      .map((item) => item.arrangement)
      .filter((arr): arr is NonNullable<typeof arr> => Boolean(arr))
      .map(({ arrangementsToTags, ...arr }) => ({
        ...arr,
        tags: arrangementsToTags.map((at) => at.tag).filter(Boolean),
      })),
  };
}

export const getShowForApi = cachedRead('show-api-v4', fetchShowForApi, {
  tags: (id) => [TAGS.shows, TAGS.arrangements, TAGS.tags, ...(/^\d+$/.test(id) ? [TAGS.show(id)] : [])],
  atBuildWithoutDb: null as ShowApiDetail | null,
});

/** Same as getShowForApi, uncached, for the admin edit page. */
export function getShowForAdmin(id: string) {
  return fetchShowForApi(id);
}

// ---------------------------------------------------------------------------
// Uncached lookups for invalidation
// ---------------------------------------------------------------------------

/** A show's current slug, uncached. Null when the show does not exist. */
export async function getShowSlugById(showId: number): Promise<string | null> {
  const [row] = await db.select({ slug: shows.slug }).from(shows).where(eq(shows.id, showId)).limit(1);
  return row?.slug ?? null;
}
