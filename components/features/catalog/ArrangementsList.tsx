import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Pagination } from '@/components/features/filters/pagination';
import { ARRANGEMENTS_FILTER_FIELDS } from '@/lib/filters/filter-definitions';
import { CATALOG_LIMIT_OPTIONS, catalogHref } from '@/lib/filters/catalog-params';
import { ARRANGEMENTS_DEFAULT_LIMIT, queryArrangements, type CatalogFilters } from '@/lib/services/catalog';
import { PATHS } from '@/lib/cache-tags';
import { SearchResults } from '@/components/features/search/SearchResults';
import { SearchTracker } from '@/components/features/search/SearchTracker';
import type { SiteSearchResponse } from '@/lib/build/types';
import { reportError } from '@/lib/observability/report-error';
import { searchSite } from '@/lib/services/build-catalog';
import { ArrangementResults } from './ArrangementResults';
import { paginationFor } from './ShowsList';

/** One page of arrangements, rendered on the server from the URL's filters. */
export async function ArrangementsList({ filters }: { filters: CatalogFilters }) {
  const page = await queryArrangements(filters);

  return (
    <>
      <ArrangementResults items={page.rows} />

      {page.rows.length === 0 && <NoArrangements filters={filters} />}

      {page.rows.length > 0 && (
        <Pagination
          pagination={paginationFor(page)}
          hrefForPage={(p) => catalogHref(PATHS.arrangements, { ...filters, page: p }, ARRANGEMENTS_DEFAULT_LIMIT, ARRANGEMENTS_FILTER_FIELDS)}
          limitOptions={CATALOG_LIMIT_OPTIONS}
          defaultLimit={ARRANGEMENTS_DEFAULT_LIMIT}
        />
      )}
    </>
  );
}

/**
 * Nothing on this page of the catalog. A search that came up empty shows the
 * closest spellings from the whole catalog (the page's other filters are not
 * applied to them) and offers to have us write the song (#83).
 */
async function NoArrangements({ filters }: { filters: CatalogFilters }) {
  let closest: SiteSearchResponse | null = null;
  if (filters.search) {
    try {
      closest = await searchSite(filters.search);
    } catch (error) {
      await reportError(error, { operation: 'ArrangementsList.closest' });
    }
  }
  const filtered = filters.conditions.length > 0;
  // The catalog's own search reads titles, composers and arrangers; site
  // search also reads source pieces and shows, so it can find real matches here.
  const found = Boolean(closest && !closest.fuzzy && closest.arrangements.length > 0);

  return (
    <div className="mx-auto max-w-2xl py-14">
      <h2 className="text-xl font-semibold mb-2 text-center">
        {found
          ? `Arrangements matching “${filters.search}”`
          : filters.search
            ? `No arrangements match “${filters.search}”${filtered ? ' with these filters' : ''}`
            : 'No arrangements match these filters'}
      </h2>
      {closest ? (
        <div className="mt-6">
          {filtered && closest.arrangements.length > 0 && (
            <p className="mb-3 text-sm text-muted-foreground">From the whole catalog, without your filters:</p>
          )}
          <SearchResults results={{ ...closest, shows: [], collections: [], fuzzy: closest.fuzzy || closest.arrangements.length === 0 }} source="catalog-no-results" />
          <SearchTracker query={closest.query} results={found ? closest.arrangements.length : 0} fuzzy={closest.fuzzy} surface="catalog" />
        </div>
      ) : (
        <p className="text-muted-foreground mb-6 text-center">Try fewer filters or a different search.</p>
      )}
      <div className="mt-6 text-center">
        <Button asChild variant={closest ? 'outline' : 'default'}>
          <Link href={PATHS.arrangements}>Clear all filters</Link>
        </Button>
      </div>
    </div>
  );
}

/** "N arrangements" for the filter bar. Shares the list's read (React cache). */
export async function ArrangementsResultCount({ filters }: { filters: CatalogFilters }) {
  const { total } = await queryArrangements(filters);
  return <>{`${total} arrangement${total !== 1 ? 's' : ''}`}</>;
}
