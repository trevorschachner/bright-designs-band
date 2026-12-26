'use client'

import dynamic from 'next/dynamic'
import { useEffect, useState } from 'react'
import { Search } from 'lucide-react'
import { Button } from '@/components/ui/button'

// Loaded the first time search opens: the dialog, the results list and their
// buttons stay out of every page's first load (#83, Lighthouse budget).
const SearchPalette = dynamic(() => import('./SearchPalette'), { ssr: false })

const isTyping = (target: EventTarget | null) => {
  const el = target as HTMLElement | null
  if (!el || typeof el.closest !== 'function') return false
  return Boolean(el.closest('input, textarea, select, [contenteditable="true"], [role="textbox"]'))
}

/**
 * The header's search button, and the shortcuts that open the same palette:
 * ⌘K / Ctrl+K anywhere, "/" when not typing in a field. The header renders
 * one per breakpoint; only one of them (`shortcuts`) listens for the keys.
 */
export function SearchButton({ className, shortcuts = true }: { className?: string; shortcuts?: boolean }) {
  const [open, setOpen] = useState(false)
  // Stays mounted after the first open so the last search is still there.
  const [loaded, setLoaded] = useState(false)

  useEffect(() => {
    if (!shortcuts) return
    const onKeyDown = (event: KeyboardEvent) => {
      const combo = (event.metaKey || event.ctrlKey) && !event.altKey && event.key.toLowerCase() === 'k'
      const slash = event.key === '/' && !event.metaKey && !event.ctrlKey && !event.altKey && !isTyping(event.target)
      if (!combo && !slash) return
      event.preventDefault()
      setLoaded(true)
      setOpen((value) => (combo ? !value : true))
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [shortcuts])

  return (
    <>
      <Button
        type="button"
        variant="ghost"
        size="icon"
        className={className}
        aria-label="Search shows and arrangements"
        aria-keyshortcuts={shortcuts ? "Meta+K Control+K /" : undefined}
        title="Search (⌘K)"
        onClick={() => {
          setLoaded(true)
          setOpen(true)
        }}
      >
        <Search aria-hidden="true" />
      </Button>
      {loaded && <SearchPalette open={open} onOpenChange={setOpen} />}
    </>
  )
}
