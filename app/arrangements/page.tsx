import type { Metadata } from 'next';
import { Suspense, type ReactNode } from 'react';
import { FilterBar } from '@/components/features/filters/filter-bar';
import { ResaleCallout } from '@/components/features/resale-callout';
import { ArrangementsSkeleton } from '@/components/features/catalog/CatalogSkeleton';
import { ArrangementsList, ArrangementsResultCount } from '@/components/features/catalog/ArrangementsList';
import { ARRANGEMENTS_FILTER_FIELDS } from '@/lib/filters/filter-definitions';
import { catalogCanonical, catalogRobots } from '@/lib/seo/metadata';
import { getArrangementYears } from '@/lib/services/arrangements';
import { ARRANGEMENTS_DEFAULT_LIMIT, parseArrangementsQuery } from '@/lib/services/catalog';

// Dynamic (it reads searchParams); the data itself is tag-cached in lib/services/catalog.ts.

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

/** Title and description come from the layout; only the canonical and robots depend on the query. */
export async function generateMetadata({ searchParams }: { searchParams: SearchParams }): Promise<Metadata> {
  const filters = parseArrangementsQuery(await searchParams);
  const robots = catalogRobots(filters, ARRANGEMENTS_DEFAULT_LIMIT);
  return { alternates: { canonical: catalogCanonical('/arrangements', filters, ARRANGEMENTS_DEFAULT_LIMIT) }, ...(robots ? { robots } : {}) };
}

/**
 * The arrangements catalog, rendered on the server from the URL
 * (lib/filters/catalog-params.ts). FilterBar is a client island that rewrites
 * the query string; the table re-renders here.
 */
export default async function ArrangementsPage({ searchParams }: { searchParams: SearchParams }) {
  const filters = parseArrangementsQuery(await searchParams);

  return (
    <div className="container mx-auto px-4 py-10 sm:py-14">
      <div className="mb-8">
        <h1 className="text-3xl sm:text-4xl font-heading font-bold tracking-tight text-brand-midnight mb-6">Arrangements</h1>

        <ResaleCallout kind="catalog" className="mb-8" />

        {/* Filter Bar (reads useSearchParams, so it has its own boundary) */}
        <Suspense fallback={<div className="h-10" />}>
          <ArrangementsFilterBar
            resultCount={
              <Suspense fallback="Loading...">
                <ArrangementsResultCount filters={filters} />
              </Suspense>
            }
          />
        </Suspense>
      </div>

      <Suspense fallback={<ArrangementsSkeleton />}>
        <ArrangementsList filters={filters} />
      </Suspense>
    </div>
  );
}

/** The filter bar with its Year chips. Async, so only the bar waits for the years. */
async function ArrangementsFilterBar({ resultCount }: { resultCount: ReactNode }) {
  return (
    <FilterBar
      filterFields={ARRANGEMENTS_FILTER_FIELDS}
      defaultLimit={ARRANGEMENTS_DEFAULT_LIMIT}
      years={await getArrangementYears()}
      resultCount={resultCount}
    />
  );
}
