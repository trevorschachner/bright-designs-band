'use client'

import { useEffect, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import { Search } from 'lucide-react'
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog'
import { siteSearchCount, type SiteSearchResponse } from '@/lib/build/types'
import { trackClientEvent } from '@/lib/observability/track'
import { SearchResults } from './SearchResults'

const MIN_QUERY = 2

type Answer = { for: string; results: SiteSearchResponse } | { for: string; error: true }

/**
 * The header search (#83), opened with ⌘K, Ctrl+K or "/". Loaded on first
 * open (SearchButton), so the pages that never search do not pay for it.
 *
 * Keyboard only: type, ↓ and ↑ walk the results, Enter opens the one marked
 * (or the full results page when none is), Tab reaches each row's play and
 * "Add to show" buttons, Esc closes.
 */
export default function SearchPalette({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
  const router = useRouter()
  const [query, setQuery] = useState('')
  const [answer, setAnswer] = useState<Answer | null>(null)
  const [active, setActive] = useState(-1)
  const inputRef = useRef<HTMLInputElement>(null)
  const listRef = useRef<HTMLDivElement>(null)

  const q = query.trim()
  const current = answer && answer.for === q ? answer : null
  const results = current && 'results' in current ? current.results : null
  const loading = q.length >= MIN_QUERY && current === null

  useEffect(() => {
    if (!open || q.length < MIN_QUERY) return
    const controller = new AbortController()
    const timer = setTimeout(async () => {
      try {
        const response = await fetch(`/api/search?q=${encodeURIComponent(q)}`, { signal: controller.signal })
        if (!response.ok) throw new Error(String(response.status))
        const body = (await response.json()) as SiteSearchResponse
        setAnswer({ for: q, results: body })
        setActive(-1)
        const count = siteSearchCount(body)
        trackClientEvent('search', { query: q, results: count, fuzzy: body.fuzzy, surface: 'palette' })
        if (count === 0) trackClientEvent('zero_results', { query: q, surface: 'palette' })
      } catch (error) {
        if ((error as { name?: string }).name !== 'AbortError') setAnswer({ for: q, error: true })
      }
    }, 200)
    return () => {
      clearTimeout(timer)
      controller.abort()
    }
  }, [open, q])

  // Mark the active result in the list and point the input at it for screen readers.
  useEffect(() => {
    const items = listRef.current?.querySelectorAll<HTMLElement>('[data-result]') ?? []
    items.forEach((item, index) => {
      item.id = `search-result-${index}`
      if (index === active) {
        item.dataset.active = 'true'
        item.scrollIntoView?.({ block: 'nearest' })
      } else {
        delete item.dataset.active
      }
    })
    const input = inputRef.current
    if (!input) return
    if (active >= 0 && active < items.length) input.setAttribute('aria-activedescendant', `search-result-${active}`)
    else input.removeAttribute('aria-activedescendant')
  }, [active, results])

  const close = () => onOpenChange(false)

  const onKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    const items = listRef.current?.querySelectorAll<HTMLElement>('[data-result]') ?? []
    if (event.key === 'ArrowDown') {
      event.preventDefault()
      if (items.length) setActive((index) => (index + 1) % items.length)
    } else if (event.key === 'ArrowUp') {
      event.preventDefault()
      if (items.length) setActive((index) => (index <= 0 ? items.length - 1 : index - 1))
    } else if (event.key === 'Enter') {
      event.preventDefault()
      if (active >= 0 && items[active]) items[active].click()
      else if (q.length >= MIN_QUERY) {
        close()
        router.push(`/search?q=${encodeURIComponent(q)}`)
      }
    }
  }

  const count = results ? siteSearchCount(results) : 0

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        className="top-[8vh] flex max-h-[84vh] w-[calc(100vw-1.5rem)] max-w-2xl translate-y-0 flex-col gap-0 overflow-hidden p-0 data-[state=closed]:slide-out-to-top-[6vh] data-[state=open]:slide-in-from-top-[6vh]"
        onOpenAutoFocus={(event) => {
          event.preventDefault()
          inputRef.current?.focus()
        }}
      >
        <DialogTitle className="sr-only">Search shows and arrangements</DialogTitle>
        <DialogDescription className="sr-only">
          Type a song, composer or show. Use the arrow keys to move through results and Enter to open one.
        </DialogDescription>
        <div className="relative border-b border-border">
          <Search className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
          <input
            ref={inputRef}
            // Not type="search": its built-in clear button sits under the dialog's close button.
            type="text"
            inputMode="search"
            enterKeyHint="search"
            role="combobox"
            aria-expanded={count > 0}
            aria-controls="search-palette-results"
            aria-autocomplete="list"
            aria-label="Search shows and arrangements"
            placeholder="Song, composer or show"
            value={query}
            onChange={(event) => {
              setQuery(event.target.value)
              setActive(-1)
            }}
            onKeyDown={onKeyDown}
            maxLength={200}
            autoComplete="off"
            className="h-14 w-full bg-transparent pl-12 pr-14 text-base text-foreground placeholder:text-muted-foreground focus:outline-none"
          />
        </div>

        <div id="search-palette-results" ref={listRef} className="min-h-24 flex-1 overflow-y-auto px-4 py-4">
          <p className="sr-only" role="status" aria-live="polite">
            {loading ? 'Searching' : results ? (count === 0 ? 'No results' : `${count} result${count === 1 ? '' : 's'}`) : ''}
          </p>
          {q.length < MIN_QUERY && (
            <p className="py-6 text-center text-sm text-muted-foreground">
              Search every show and arrangement by song, composer or title. You can listen and add to your show from here.
            </p>
          )}
          {loading && <p className="py-6 text-center text-sm text-muted-foreground">Searching…</p>}
          {current && 'error' in current && (
            <p className="py-6 text-center text-sm text-destructive">Search is not answering. Check your connection and try again.</p>
          )}
          {results && <SearchResults results={results} source="search-palette" onNavigate={close} headingLevel="h3" />}
        </div>

        <div className="hidden items-center justify-between gap-4 border-t border-border px-4 py-2 text-xs text-muted-foreground sm:flex">
          <span>↑ ↓ to move · Enter to open · Esc to close</span>
          {q.length >= MIN_QUERY && <span>Enter with nothing marked shows every result</span>}
        </div>
      </DialogContent>
    </Dialog>
  )
}
