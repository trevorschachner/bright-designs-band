'use client'

import Link from 'next/link'
import { Sparkles } from 'lucide-react'
import { CatalogPlayButton } from '@/components/features/catalog/CatalogPlayButton'
import { AddToShowButton } from '@/components/features/build/AddToShowButton'
import { Button } from '@/components/ui/button'
import type { BuildArrangement, SiteSearchResponse } from '@/lib/build/types'
import { siteSearchCount } from '@/lib/build/types'
import { clock } from '@/lib/display'

/** The builder, with the new-custom-piece form open on this song. */
export const customRequestHref = (song: string) => `/build?custom=${encodeURIComponent(song.slice(0, 200))}`

const short = (text: string) => (text.length > 40 ? `${text.slice(0, 40)}…` : text)

export function arrangementMeta(a: BuildArrangement): string {
  return [a.scene, a.durationSeconds ? clock(a.durationSeconds) : null, a.showTitle ? `from ${a.showTitle}` : null, a.composer]
    .filter(Boolean)
    .join(' · ')
}

/** Why a part is listed when its own title does not say: the source piece that matched. */
function sourceFor(results: SiteSearchResponse): Map<string, string> {
  const bySlug = new Map<string, string>()
  for (const piece of results.pieces) {
    const label = piece.composer ? `${piece.title} (${piece.composer})` : piece.title
    for (const a of piece.arrangements) if (!bySlug.has(a.slug)) bySlug.set(a.slug, label)
  }
  return bySlug
}

/**
 * Grouped search results, shared by the header palette and /search: shows,
 * arrangements (play and "Add to show" on each), collections. When nothing
 * matched, or only near spellings did, it offers to have us write the song.
 *
 * Every result link carries `data-result`, which the palette's arrow keys
 * walk. `onNavigate` lets the palette close itself when a link is followed.
 */
export function SearchResults({
  results,
  source,
  onNavigate,
  headingLevel = 'h2',
}: {
  results: SiteSearchResponse
  /** Where the results sit, for the cart's analytics. */
  source: string
  onNavigate?: () => void
  headingLevel?: 'h2' | 'h3'
}) {
  const Heading = headingLevel
  const count = siteSearchCount(results)
  const sources = sourceFor(results)
  const linkClass =
    'rounded-sm font-medium text-foreground underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring data-[active=true]:underline'
  const rowClass = 'flex items-center gap-3 py-3 has-[[data-active=true]]:bg-muted/60'

  return (
    <div>
      {(count === 0 || results.fuzzy) && results.query && (
        <div className="mb-5 rounded-lg border border-border bg-muted/30 p-4">
          <p className="text-sm text-foreground">
            {count === 0
              ? `Nothing in the catalog matches “${results.query}”.`
              : `No exact match for “${results.query}”. These are the closest.`}{' '}
            We can write it for your band.
          </p>
          <Button asChild variant="outline" size="sm" className="mt-3">
            <Link href={customRequestHref(results.query)} onClick={onNavigate} data-result>
              <Sparkles aria-hidden="true" />
              Request a custom arrangement of “{short(results.query)}”
            </Link>
          </Button>
        </div>
      )}

      {results.shows.length > 0 && (
        <section aria-label="Shows" className="mb-6">
          <Heading className="mb-1 text-sm font-semibold text-muted-foreground">Shows</Heading>
          <ul className="divide-y divide-border border-y border-border">
            {results.shows.map((show) => (
              <li key={show.id} className={rowClass}>
                <div className="min-w-0 flex-1 px-1">
                  <Link href={`/shows/${show.slug}`} onClick={onNavigate} data-result className={linkClass}>
                    {show.title}
                  </Link>
                  <p className="text-sm text-muted-foreground">
                    {[show.year, show.parts > 0 ? `${show.parts} part${show.parts === 1 ? '' : 's'}` : null].filter(Boolean).join(' · ') || 'Show'}
                  </p>
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}

      {results.arrangements.length > 0 && (
        <section aria-label="Arrangements" className="mb-6">
          <Heading className="mb-1 text-sm font-semibold text-muted-foreground">Arrangements</Heading>
          <ul className="divide-y divide-border border-y border-border">
            {results.arrangements.map((a) => (
              <li key={a.id} className={rowClass}>
                {a.audioUrl ? (
                  <CatalogPlayButton
                    variant="round"
                    track={{ src: a.audioUrl, title: a.title, showTitle: a.showTitle ?? undefined, arrangementId: a.id }}
                  />
                ) : (
                  <span className="h-11 w-11 shrink-0 rounded-full bg-muted" aria-hidden="true" />
                )}
                <div className="min-w-0 flex-1">
                  <Link href={`/arrangements/${a.slug}`} onClick={onNavigate} data-result className={`${linkClass} break-words leading-snug`}>
                    {a.title}
                  </Link>
                  <p className="text-sm text-muted-foreground">{arrangementMeta(a) || 'Arrangement'}</p>
                  {sources.has(a.slug) && <p className="text-sm text-muted-foreground">Arranges {sources.get(a.slug)}</p>}
                </div>
                <AddToShowButton arrangement={a} source={source} variant="icon" />
              </li>
            ))}
          </ul>
        </section>
      )}

      {results.collections.length > 0 && (
        <section aria-label="Collections" className="mb-2">
          <Heading className="mb-1 text-sm font-semibold text-muted-foreground">Collections</Heading>
          <ul className="divide-y divide-border border-y border-border">
            {results.collections.map((c) => (
              <li key={c.slug} className={rowClass}>
                <div className="px-1">
                  <Link href={`/collections/${c.slug}`} onClick={onNavigate} data-result className={linkClass}>
                    {c.title}
                  </Link>
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  )
}
