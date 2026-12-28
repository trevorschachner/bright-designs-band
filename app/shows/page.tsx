import type { Metadata } from 'next';
import { cache, Suspense, type ComponentProps } from 'react';
import { ShowCatalogHero } from '@/components/features/shows/ShowCatalogHero';
import { FilterSidebar } from '@/components/features/filters/filter-sidebar';
import { ActiveFilterChips } from '@/components/features/catalog/ActiveFilterChips';
import { CatalogSkeleton } from '@/components/features/catalog/CatalogSkeleton';
import { ShowsList, ShowsResultCount } from '@/components/features/catalog/ShowsList';
import { showsFilterFields } from '@/lib/filters/filter-definitions';
import { catalogCanonical, catalogRobots } from '@/lib/seo/metadata';
import { parseShowsQuery, SHOWS_DEFAULT_LIMIT } from '@/lib/services/catalog';
import { getShowFilterOptions } from '@/lib/services/shows';

// Dynamic (it reads searchParams); the data itself is tag-cached in lib/services/catalog.ts.

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

/** Title and description come from the layout; only the canonical and robots depend on the query. */
export async function generateMetadata({ searchParams }: { searchParams: SearchParams }): Promise<Metadata> {
  const filters = parseShowsQuery(await searchParams);
  const robots = catalogRobots(filters, SHOWS_DEFAULT_LIMIT);
  return { alternates: { canonical: catalogCanonical('/shows', filters, SHOWS_DEFAULT_LIMIT) }, ...(robots ? { robots } : {}) };
}

/**
 * The show catalog, rendered on the server. The URL is the filter state:
 * `?search=&difficulty=&size=&year=&includes=&parts=&theme=&sort=&page=&limit=`
 * (lib/filters/catalog-params.ts; unknown fields and values are ignored). The filter controls are client islands that
 * rewrite the URL; the list below re-renders here from the new query.
 */
export default async function ShowsPage({ searchParams }: { searchParams: SearchParams }) {
  const filters = parseShowsQuery(await searchParams);
  const sidebarProps = {
    defaultLimit: SHOWS_DEFAULT_LIMIT,
    resultCount: (
      <Suspense fallback="Loading...">
        <ShowsResultCount filters={filters} />
      </Suspense>
    ),
  };

  return (
    <div>
      <ShowCatalogHero />

      <div className="flex min-h-screen">
        {/* Desktop sidebar. A CSS breakpoint, not a measured window width. */}
        <div className="hidden lg:block flex-shrink-0">
          <Suspense fallback={<aside className="w-80 border-r border-border bg-muted/30 h-[calc(100vh-66px)]" />}>
            <ShowsFilterSidebar {...sidebarProps} />
          </Suspense>
        </div>

        <div className="flex-1 min-w-0">
          <div className="container mx-auto px-4 py-8">
            <Suspense fallback={null}>
              <ShowsFilterChips />
            </Suspense>

            {/* Mobile filter button (opens the sidebar as a sheet) */}
            <div className="mb-6 lg:hidden">
              <Suspense fallback={null}>
                <ShowsFilterSidebar {...sidebarProps} isMobile />
              </Suspense>
            </div>

            <Suspense fallback={<CatalogSkeleton />}>
              <ShowsList filters={filters} />
            </Suspense>
          </div>
        </div>
      </div>
    </div>
  );
}

/** The filter fields with the theme names filled in, and the values shows have. Once per render. */
const showFilters = cache(async () => {
  const { values, themeLabels } = await getShowFilterOptions();
  return { fields: showsFilterFields(themeLabels), values };
});

/** Async, like the chips below, so only the controls wait for the values. */
async function ShowsFilterSidebar(props: Omit<ComponentProps<typeof FilterSidebar>, 'filterFields' | 'values'>) {
  const { fields, values } = await showFilters();
  return <FilterSidebar {...props} filterFields={fields} values={values} />;
}

async function ShowsFilterChips() {
  const { fields } = await showFilters();
  return <ActiveFilterChips filterFields={fields} defaultLimit={SHOWS_DEFAULT_LIMIT} />;
}
