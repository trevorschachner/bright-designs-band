import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Pagination } from '@/components/features/filters/pagination';
import type { ShowCardItem } from '@/components/features/shows/ShowCard';
import { SHOWS_FILTER_FIELDS } from '@/lib/filters/filter-definitions';
import { CATALOG_LIMIT_OPTIONS, catalogHref } from '@/lib/filters/catalog-params';
import { queryShows, SHOWS_DEFAULT_LIMIT, type CatalogFilters, type CatalogPage } from '@/lib/services/catalog';
import type { ShowListItem } from '@/lib/services/shows';
import { PATHS } from '@/lib/cache-tags';
import { ShowResults } from './ShowResults';

/** What a card renders and nothing more: the RSC payload carries this per show, not the whole row. */
function toCardItem(show: ShowListItem): ShowCardItem {
  return {
    id: show.id,
    slug: show.slug,
    title: show.title,
    description: show.description,
    year: show.year,
    difficulty: show.difficulty,
    duration: show.duration,
    thumbnailUrl: show.thumbnailUrl,
    graphicUrl: show.graphicUrl,
    imageUrl: show.imageUrl,
    showsToTags: show.showsToTags,
    arrangements: show.arrangements.map(({ id, slug, title, scene }) => ({ id, slug, title, scene })),
    ensembleSize: show.ensembleSize,
    preview: show.preview,
  };
}

export function paginationFor(page: CatalogPage<unknown>) {
  return {
    page: page.page,
    limit: page.pageSize,
    total: page.total,
    totalPages: page.totalPages,
    hasNext: page.page < page.totalPages,
    hasPrev: page.page > 1,
  };
}

/**
 * One page of the show catalog, rendered on the server from the URL's
 * filters. Async: the page renders it inside <Suspense> so the hero and
 * sidebar stream first.
 */
export async function ShowsList({ filters }: { filters: CatalogFilters }) {
  const page = await queryShows(filters);
  const items = page.rows.map(toCardItem);

  return (
    <>
      <ShowResults items={items} prioritizeFirst={page.page === 1} />

      {items.length === 0 && (
        <div className="text-center py-20">
          <h2 className="text-xl font-semibold mb-2">No shows match these filters</h2>
          <p className="text-muted-foreground mb-6">Try fewer filters or a different search.</p>
          <Button asChild>
            <Link href={PATHS.shows}>Clear all filters</Link>
          </Button>
        </div>
      )}

      {items.length > 0 && (
        <Pagination
          pagination={paginationFor(page)}
          hrefForPage={(p) => catalogHref(PATHS.shows, { ...filters, page: p }, SHOWS_DEFAULT_LIMIT, SHOWS_FILTER_FIELDS)}
          limitOptions={CATALOG_LIMIT_OPTIONS}
          defaultLimit={SHOWS_DEFAULT_LIMIT}
        />
      )}
    </>
  );
}

/** "N shows", for the sidebar and the mobile sheet's button. Shares the list's read (React cache). */
export async function ShowsResultCount({ filters }: { filters: CatalogFilters }) {
  const { total } = await queryShows(filters);
  return <>{`${total} show${total !== 1 ? 's' : ''}`}</>;
}
