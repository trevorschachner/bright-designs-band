'use client'

import { useEffect, useRef, useState } from 'react'
import Link from 'next/link'

import { Button, type ButtonProps } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { arrangementContactHref, showContactHref } from '@/lib/contact-link'
import type { PerusalScoreKind } from '@/lib/services/arrangements'
import { SCORE_ERROR, ScoreRequestForm } from './ScoreRequestForm'
import { openTab, showInTab } from './tab'
import { withTimeout } from './timeout'

const LABELS: Record<PerusalScoreKind, string> = { part: 'View perusal score', 'full-show': 'Full show score' }

/**
 * Set once this browser has been given a pass (the cookie itself is httpOnly).
 * Only decides whether to open the tab before asking the server: without it a
 * first-time visitor would see a blank tab open and close.
 */
const PASS_HINT = 'bdb_has_score_pass'

function hasPassHint(): boolean {
  try {
    return localStorage.getItem(PASS_HINT) === '1'
  } catch {
    return false
  }
}

function setPassHint(held: boolean): void {
  try {
    if (held) localStorage.setItem(PASS_HINT, '1')
    else localStorage.removeItem(PASS_HINT)
  } catch {
    // Blocked storage: the tab opens after the answer, or the link is offered.
  }
}

/** `blocked`: the browser would not open the tab, so there is a link to click. */
type View = 'form' | 'cap' | 'blocked' | 'error'

interface PerusalScoreButtonProps {
  slug: string
  /** The part's title. */
  title: string
  /** The show it is on; prefills the contact form at the daily cap. */
  showTitle?: string
  /** Undefined when the part has no perusal score: nothing is rendered. */
  kind: PerusalScoreKind | undefined
  /** On the part's own page: act on the `?score=` that `/scores/<slug>` redirects with. */
  readsQuery?: boolean
  size?: ButtonProps['size']
  className?: string
}

export function PerusalScoreButton({ kind, ...props }: PerusalScoreButtonProps) {
  return kind ? <ScoreButton {...props} label={LABELS[kind]} /> : null
}

function ScoreButton({
  slug,
  title,
  showTitle,
  label,
  readsQuery,
  size,
  className,
}: Omit<PerusalScoreButtonProps, 'kind'> & { label: string }) {
  const [view, setView] = useState<View | null>(null)
  const buttonRef = useRef<HTMLButtonElement>(null)
  const checking = useRef(false)
  const [busy, setBusy] = useState(false)
  const path = `/scores/${slug}`

  // Read from the address bar, not useSearchParams: the page stays cacheable.
  useEffect(() => {
    if (!readsQuery) return
    // After the first paint, so the server's markup hydrates as it was sent.
    const timer = setTimeout(() => {
      const url = new URL(window.location.href)
      const reason = url.searchParams.get('score')
      if (reason !== 'request' && reason !== 'limit') return
      if (reason === 'request') setPassHint(false)
      setView(reason === 'request' ? 'form' : 'cap')
      url.searchParams.delete('score')
      window.history.replaceState(window.history.state, '', url)
    })
    return () => clearTimeout(timer)
  }, [readsQuery])

  /** Shows the score in `tab`, or in a new one; offers the link when neither opens. */
  function openScore(tab: Window | null) {
    setPassHint(true)
    const target = tab ?? openTab()
    if (!target) return setView('blocked')
    showInTab(target, path)
    setView(null)
  }

  // Asked on the click, never on load: a refusal at the cap emails the team.
  async function handleClick() {
    if (checking.current) return
    checking.current = true
    setBusy(true)
    const tab = hasPassHint() ? openTab() : null
    try {
      const { access } = await withTimeout(async (signal) => {
        const response = await fetch(`/api/scores/${slug}/access`, { cache: 'no-store', signal })
        // 429, 500 and 404 (the score is gone since the page was built).
        if (!response.ok) throw new Error(`Perusal score access: ${response.status}`)
        return response.json()
      })
      if (access === 'granted') return openScore(tab)
      tab?.close()
      if (access === 'no_pass') {
        setPassHint(false)
        setView('form')
      } else {
        setView(access === 'cap_reached' ? 'cap' : 'error')
      }
    } catch {
      tab?.close()
      setView('error')
    } finally {
      checking.current = false
      setBusy(false)
    }
  }

  return (
    <>
      <Button
        ref={buttonRef}
        type="button"
        variant="outline"
        size={size}
        className={className}
        aria-label={`${label}: ${title}`}
        onClick={handleClick}
        disabled={busy}
        aria-busy={busy}
      >
        {label}
      </Button>
      <Dialog open={view !== null} onOpenChange={(open) => !open && setView(null)}>
        <DialogContent
          className="max-h-[90vh] w-[calc(100%-1rem)] overflow-y-auto rounded-lg p-4 sm:max-w-md sm:p-6"
          // No DialogTrigger to return to, so say where focus goes back.
          onCloseAutoFocus={(event) => {
            event.preventDefault()
            buttonRef.current?.focus()
          }}
          {...(view === 'cap' ? {} : { 'aria-describedby': undefined })}
        >
          <DialogHeader>
            <DialogTitle className="leading-snug">{label}</DialogTitle>
            {view === 'cap' ? (
              <DialogDescription className="text-base text-foreground">
                You&apos;ve viewed 15 scores today.{' '}
                <Link
                  href={showTitle ? showContactHref(showTitle) : arrangementContactHref(title)}
                  className="underline underline-offset-4"
                >
                  Come back tomorrow to see more, or contact us and we&apos;ll send what you need.
                </Link>
              </DialogDescription>
            ) : (
              <p className="text-sm text-muted-foreground">{title}</p>
            )}
          </DialogHeader>
          {view === 'form' && <ScoreRequestForm submitLabel={label} onGranted={openScore} />}
          {view === 'blocked' && (
            <>
              <p className="text-sm">Your browser blocked the new tab. Open your score here.</p>
              <Button size="lg" asChild>
                <a href={path} target="_blank" rel="noopener" onClick={() => setView(null)}>
                  {label}
                </a>
              </Button>
            </>
          )}
          {view === 'error' && (
            <p role="alert" className="text-sm text-destructive">
              {SCORE_ERROR}
            </p>
          )}
        </DialogContent>
      </Dialog>
    </>
  )
}
