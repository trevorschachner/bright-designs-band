import type { Metadata } from 'next';
import Link from 'next/link';
import { Search } from 'lucide-react';
import { SearchResults } from '@/components/features/search/SearchResults';
import { SearchTracker } from '@/components/features/search/SearchTracker';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { siteSearchCount, type SiteSearchResponse } from '@/lib/build/types';
import { reportError } from '@/lib/observability/report-error';
import { canonicalFor } from '@/lib/seo/metadata';
import { searchSite } from '@/lib/services/build-catalog';

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

// Search results are never an entry point: the catalog and the collections are.
export const metadata: Metadata = {
  title: 'Search',
  description: 'Search every Bright Designs show and arrangement by song, composer or title.',
  robots: { index: false, follow: true },
  alternates: { canonical: canonicalFor('/search') },
};

/**
 * Site search, rendered on the server (#83): the same results as the header
 * palette, for a shared link, a browser without JavaScript, or Enter from the
 * palette with nothing marked. The form is a plain GET.
 */
export default async function SearchPage({ searchParams }: { searchParams: SearchParams }) {
  const raw = (await searchParams).q;
  const q = ((Array.isArray(raw) ? raw[0] : raw) ?? '').replace(/\s+/g, ' ').trim().slice(0, 200);

  let results: SiteSearchResponse | null = null;
  let failed = false;
  if (q.length >= 2) {
    try {
      results = await searchSite(q);
    } catch (error) {
      failed = true;
      await reportError(error, { operation: 'SearchPage' });
    }
  }
  const count = results ? siteSearchCount(results) : 0;

  return (
    <div className="plus-container py-10 sm:py-14">
      <div className="max-w-3xl">
        <h1 className="plus-h1">Search</h1>
        <form action="/search" method="get" role="search" className="mt-6 flex gap-2">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
            <Input
              type="search"
              name="q"
              defaultValue={q}
              aria-label="Search shows and arrangements"
              placeholder="Song, composer or show"
              maxLength={200}
              className="h-11 pl-9 text-base"
            />
          </div>
          <Button type="submit" className="h-11">Search</Button>
        </form>

        <div className="mt-8">
          {failed ? (
            <p className="text-destructive">Search is not answering right now. Reload to try again.</p>
          ) : !results ? (
            <p className="text-muted-foreground">
              Type a song, a composer or a show title. Or browse{' '}
              <Link href="/shows" className="font-medium text-foreground underline underline-offset-4">every show</Link> and{' '}
              <Link href="/arrangements" className="font-medium text-foreground underline underline-offset-4">every arrangement</Link>.
            </p>
          ) : (
            <>
              <p className="mb-4 text-sm text-muted-foreground" aria-live="polite">
                {count === 0 ? 'No results' : `${count} result${count === 1 ? '' : 's'}`} for “{results.query}”
              </p>
              <SearchResults results={results} source="search-page" />
              <SearchTracker query={results.query} results={count} fuzzy={results.fuzzy} surface="page" />
            </>
          )}
        </div>
      </div>
    </div>
  );
}
