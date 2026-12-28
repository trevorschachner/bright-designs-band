'use client'

import { useEffect, useRef, useState } from 'react'
import { ListPlus, Search } from 'lucide-react'
import { CatalogPlayButton } from '@/components/features/catalog/CatalogPlayButton'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '@/components/ui/sheet'
import type { BuildArrangement, BuildCatalogResponse, BuildShow } from '@/lib/build/types'
import { cartActions } from '@/lib/build/use-cart'
import { durationLabel } from '@/lib/display'
import { cn } from '@/lib/utils'
import { ARRANGEMENT_SCENES, type ArrangementScene } from '@/lib/validation/enums'
import { AddToShowButton } from './AddToShowButton'

type State =
  | { status: 'loading' }
  | { status: 'error' }
  | { status: 'ready'; query: string; data: BuildCatalogResponse }

const meta = (a: BuildArrangement) =>
  [a.scene, a.durationSeconds ? durationLabel(a.durationSeconds) : null, a.showTitle ? `from ${a.showTitle}` : 'Not part of a show', a.composer]
    .filter(Boolean)
    .join(' · ')

/**
 * "Add from the catalog": search every arrangement (by title, source piece,
 * composer or show), narrow to openers, ballads or closers, listen, and add
 * without leaving the build. A search with no match offers to have us write
 * the song instead.
 */
export function CatalogDrawer({
  open,
  onOpenChange,
  onRequestCustom,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  /** "Request a custom arrangement of <song>": opens the new-piece form with the song filled in. */
  onRequestCustom: (songTitle: string) => void
}) {
  const [query, setQuery] = useState('')
  const [role, setRole] = useState<ArrangementScene | null>(null)
  const [state, setState] = useState<State>({ status: 'loading' })
  const [addingShow, setAddingShow] = useState<number | null>(null)
  const request = useRef(0)

  useEffect(() => {
    if (!open) return
    const id = ++request.current
    const q = query.trim()
    // Typing waits a beat; opening the drawer or switching a chip loads at once.
    const timer = setTimeout(
      async () => {
        try {
          const params = new URLSearchParams()
          if (q) params.set('q', q)
          if (role) params.set('role', role)
          const response = await fetch(`/api/build/catalog?${params}`)
          if (!response.ok) throw new Error(String(response.status))
          const data = (await response.json()) as BuildCatalogResponse
          if (id === request.current) setState({ status: 'ready', query: q, data })
        } catch {
          if (id === request.current) setState({ status: 'error' })
        }
      },
      q ? 250 : 0
    )
    return () => clearTimeout(timer)
  }, [open, query, role])

  const addWholeShow = async (show: BuildShow) => {
    setAddingShow(show.id)
    try {
      const response = await fetch(`/api/build/catalog?show=${show.id}`)
      if (!response.ok) return
      const body = (await response.json()) as { show: { id: number; title: string }; arrangements: BuildArrangement[] }
      cartActions.addShow(body.show, body.arrangements, 'builder-drawer')
    } finally {
      setAddingShow(null)
    }
  }

  const ready = state.status === 'ready' ? state : null
  const nothing = ready !== null && ready.data.arrangements.length === 0 && ready.data.shows.length === 0

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="right" className="flex w-full flex-col gap-0 p-0 sm:max-w-xl">
        <SheetHeader className="space-y-3 border-b border-border p-6 pr-14 text-left">
          <SheetTitle>Add from the catalog</SheetTitle>
          <SheetDescription>Search by song, composer or show. Everything here is available.</SheetDescription>
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
            <Input
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Libertango, Holst, Gold Rush…"
              aria-label="Search the catalog"
              className="pl-9"
              maxLength={200}
            />
          </div>
          <div className="flex flex-wrap gap-2" role="group" aria-label="Where it goes in the show">
            {[null, ...ARRANGEMENT_SCENES].map((value) => (
              <button
                key={value ?? 'all'}
                type="button"
                aria-pressed={role === value}
                onClick={() => setRole(value)}
                className={cn(
                  'min-h-9 rounded-full border px-3 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2',
                  role === value ? 'border-transparent bg-action text-action-foreground' : 'border-border bg-background text-foreground hover:bg-muted'
                )}
              >
                {value ? `${value}s` : 'All'}
              </button>
            ))}
          </div>
        </SheetHeader>

        <div className="flex-1 overflow-y-auto px-6 pb-28 pt-4" aria-live="polite" aria-busy={state.status === 'loading'}>
          {state.status === 'loading' && <p className="py-8 text-center text-sm text-muted-foreground">Loading the catalog…</p>}
          {state.status === 'error' && (
            <p className="py-8 text-center text-sm text-destructive">We could not load the catalog. Check your connection and try again.</p>
          )}

          {ready && (ready.data.fuzzy || nothing) && ready.query && (
            <div className="mb-4 rounded-lg border border-border bg-muted/30 p-4">
              <p className="text-sm text-foreground">
                {nothing
                  ? `Nothing in the catalog matches “${ready.query}”.`
                  : `No exact match for “${ready.query}”. These are the closest.`}{' '}
                We can write it for your band.
              </p>
              <Button type="button" variant="outline" size="sm" className="mt-3" onClick={() => onRequestCustom(ready.query)}>
                Request a custom arrangement of “{ready.query.length > 40 ? `${ready.query.slice(0, 40)}…` : ready.query}”
              </Button>
            </div>
          )}
          {ready && nothing && !ready.query && (
            <p className="py-8 text-center text-sm text-muted-foreground">No {role ? `${role.toLowerCase()}s` : 'arrangements'} in the catalog yet.</p>
          )}

          {ready && ready.data.shows.length > 0 && (
            <section aria-labelledby="drawer-shows" className="mb-6">
              <h3 id="drawer-shows" className="mb-2 text-sm font-semibold text-foreground">
                Whole shows
              </h3>
              <ul className="divide-y divide-border border-y border-border">
                {ready.data.shows.map((show) => (
                  <li key={show.id} className="flex items-center gap-3 py-3">
                    <div className="min-w-0 flex-1">
                      <p className="font-medium text-foreground">{show.title}</p>
                      <p className="text-sm text-muted-foreground">
                        {[show.year, `${show.parts} part${show.parts === 1 ? '' : 's'}`].filter(Boolean).join(' · ')}
                      </p>
                    </div>
                    <Button type="button" variant="outline" size="sm" disabled={addingShow === show.id} onClick={() => addWholeShow(show)}>
                      <ListPlus aria-hidden="true" />
                      {addingShow === show.id ? 'Adding…' : 'Use whole show'}
                    </Button>
                  </li>
                ))}
              </ul>
            </section>
          )}

          {ready && ready.data.arrangements.length > 0 && (
            <section aria-labelledby="drawer-arrangements">
              <h3 id="drawer-arrangements" className="mb-2 text-sm font-semibold text-foreground">
                Arrangements
              </h3>
              <ul className="divide-y divide-border border-y border-border">
                {ready.data.arrangements.map((arrangement) => (
                  <li key={arrangement.id} className="flex items-center gap-3 py-3">
                    {arrangement.audioUrl ? (
                      <CatalogPlayButton
                        variant="round"
                        track={{
                          src: arrangement.audioUrl,
                          title: arrangement.title,
                          showTitle: arrangement.showTitle ?? undefined,
                          arrangementId: arrangement.id,
                        }}
                      />
                    ) : (
                      <span className="h-11 w-11 shrink-0 rounded-full bg-muted" aria-hidden="true" />
                    )}
                    <div className="min-w-0 flex-1">
                      <p className="break-words font-medium leading-snug text-foreground">{arrangement.title}</p>
                      <p className="text-sm text-muted-foreground">{meta(arrangement)}</p>
                    </div>
                    <AddToShowButton arrangement={arrangement} source="builder-drawer" variant="icon" />
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>
      </SheetContent>
    </Sheet>
  )
}
