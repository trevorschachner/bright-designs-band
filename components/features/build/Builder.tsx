'use client'

import Link from 'next/link'
import { useEffect, useMemo, useRef, useState } from 'react'
import { ListMusic, Play, Plus, Sparkles } from 'lucide-react'
import { useAudioActions } from '@/components/features/audio/AudioProvider'
import { Button } from '@/components/ui/button'
import { isFull } from '@/lib/build/cart'
import { buildTotals, buildWarnings } from '@/lib/build/summary'
import type { BuildCatalogResponse } from '@/lib/build/types'
import { cartActions, useCart } from '@/lib/build/use-cart'
import { clock } from '@/lib/display'
import { useIsClient } from '@/lib/hooks/use-is-client'
import { cn } from '@/lib/utils'
import { MAX_LINES, type NewCustomBrief } from '@/lib/validation/show-requests'
import { BandForm } from './BandForm'
import { CatalogDrawer } from './CatalogDrawer'
import { CustomPieceDialog, EMPTY_BRIEF } from './CustomPieceDialog'
import { MovementList, buildQueue } from './MovementList'
import { ReviewStep } from './ReviewStep'

type Step = 'movements' | 'band' | 'review'

const STEPS: { id: Step; label: string }[] = [
  { id: 'movements', label: 'Movements' },
  { id: 'band', label: 'Your band' },
  { id: 'review', label: 'Review and send' },
]

/**
 * The show builder (/build, #84). Three steps over one cart
 * (lib/build/cart.ts): pick and order the movements, describe the band,
 * review and send. The cart lives in this browser, so the build survives a
 * reload and follows the director across the catalog.
 */
export function Builder() {
  const cart = useCart()
  const isClient = useIsClient()
  const { play } = useAudioActions()
  const [step, setStep] = useState<Step>('movements')
  const [drawerOpen, setDrawerOpen] = useState(false)
  const [customOpen, setCustomOpen] = useState(false)
  const [customInitial, setCustomInitial] = useState<NewCustomBrief>(EMPTY_BRIEF)
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})
  const headingRef = useRef<HTMLHeadingElement>(null)

  const { lines, plan } = cart
  const totals = useMemo(() => buildTotals(lines), [lines])
  const warnings = useMemo(() => buildWarnings(lines, plan.targetRuntime), [lines, plan.targetRuntime])
  const queue = useMemo(() => buildQueue(lines), [lines])
  const full = isFull(cart)

  // The cart holds a snapshot of each arrangement from when it was added.
  // Once per visit, bring them up to date with the catalog (a retitled part,
  // new audio, a part since removed).
  const refreshed = useRef(false)
  useEffect(() => {
    if (!isClient || refreshed.current) return
    const ids = lines.flatMap((line) => (line.kind === 'arrangement' ? [line.arrangementId] : []))
    refreshed.current = true
    if (ids.length === 0) return
    fetch(`/api/build/catalog?ids=${ids.join(',')}`)
      .then((response) => (response.ok ? (response.json() as Promise<BuildCatalogResponse>) : null))
      .then((body) => body && cartActions.refresh(body.arrangements))
      .catch(() => {
        // Offline or a server fault: the snapshots still show, and submit re-checks every id.
      })
  }, [isClient, lines])

  const go = (next: Step) => {
    setStep(next)
    // Move reading position and focus to the top of the new step.
    requestAnimationFrame(() => headingRef.current?.focus())
  }

  const openCustom = (songTitle = '') => {
    setCustomInitial({ ...EMPTY_BRIEF, songTitle })
    setDrawerOpen(false)
    setCustomOpen(true)
  }

  // /build?custom=<song>: a search that found nothing sends the director here
  // to ask for that song. Open the form once, then drop the param so a reload
  // or the back button does not open it again.
  const customHandled = useRef(false)
  useEffect(() => {
    if (!isClient || customHandled.current) return
    customHandled.current = true
    const url = new URL(window.location.href)
    const song = url.searchParams.get('custom')
    if (song === null) return
    url.searchParams.delete('custom')
    window.history.replaceState(window.history.state, '', `${url.pathname}${url.search}${url.hash}`)
    // After this render, so the dialog opens over a settled page.
    requestAnimationFrame(() => {
      setStep('movements')
      setCustomInitial({ ...EMPTY_BRIEF, songTitle: song.trim().slice(0, 200) })
      setCustomOpen(true)
    })
  }, [isClient])

  const empty = lines.length === 0
  const stepIndex = STEPS.findIndex((s) => s.id === step)

  return (
    <div className="plus-container py-10 sm:py-14">
      <header className="max-w-3xl">
        <h1 className="plus-h1">Build your own show</h1>
        <p className="plus-body-lg mt-4">
          Pick movements from any of our shows, ask for changes to any one of them, and add new music you want written.
          Send it to us and we will write back within 24 hours with a quote.
        </p>
      </header>

      {/* Until the cart has been read from this browser, show neither the empty state nor a stale list. */}
      {!isClient ? (
        <p className="mt-12 text-muted-foreground">Loading your show…</p>
      ) : empty ? (
        <EmptyBuild onBrowse={() => setDrawerOpen(true)} onCustom={() => openCustom()} />
      ) : (
        <>
          <nav aria-label="Steps" className="mt-8">
            <ol className="flex flex-wrap gap-2">
              {STEPS.map((s, index) => (
                <li key={s.id}>
                  <button
                    type="button"
                    onClick={() => go(s.id)}
                    aria-current={step === s.id ? 'step' : undefined}
                    className={cn(
                      'flex min-h-11 items-center gap-2 rounded-full border px-4 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2',
                      step === s.id
                        ? 'border-transparent bg-secondary text-secondary-foreground'
                        : 'border-border bg-background text-foreground hover:bg-muted'
                    )}
                  >
                    <span className="tabular-nums">{index + 1}</span>
                    {s.label}
                  </button>
                </li>
              ))}
            </ol>
          </nav>

          <div className="mt-8 grid gap-10 lg:grid-cols-[minmax(0,1fr)_20rem]">
            <div>
              <h2 ref={headingRef} tabIndex={-1} className="sr-only focus:outline-none">
                Step {stepIndex + 1} of {STEPS.length}: {STEPS[stepIndex].label}
              </h2>

              {step === 'movements' && (
                <div className="space-y-5">
                  <MovementList lines={lines} />
                  <div className="flex flex-col gap-3 sm:flex-row">
                    <Button type="button" variant="outline" disabled={full} onClick={() => setDrawerOpen(true)}>
                      <Plus aria-hidden="true" />
                      Add from the catalog
                    </Button>
                    <Button type="button" variant="outline" disabled={full} onClick={() => openCustom()}>
                      <Sparkles aria-hidden="true" />
                      Add a new custom piece
                    </Button>
                  </div>
                  {full && <p className="text-sm text-muted-foreground">A build holds up to {MAX_LINES} movements. Remove one to add another.</p>}
                </div>
              )}
              {step === 'band' && <BandForm plan={plan} errors={fieldErrors} />}
              {step === 'review' && <ReviewStep cart={cart} onFieldErrors={setFieldErrors} onEdit={go} />}
            </div>

            <aside aria-label="Your show so far" className="lg:sticky lg:top-24 lg:self-start">
              <div className="rounded-lg border border-border bg-card p-5 shadow-sm">
                <h2 className="font-heading text-lg font-bold text-foreground">Your show so far</h2>
                <dl className="mt-3 space-y-2 text-sm">
                  <div className="flex justify-between gap-4">
                    <dt className="text-muted-foreground">Movements</dt>
                    <dd className="font-medium tabular-nums text-foreground">{totals.movements}</dd>
                  </div>
                  <div className="flex justify-between gap-4">
                    <dt className="text-muted-foreground">Music so far</dt>
                    <dd className="font-medium tabular-nums text-foreground">
                      {totals.seconds > 0 ? clock(totals.seconds) : '—'}
                      {totals.seconds > 0 && totals.unknownLengths > 0 ? ' +' : ''}
                    </dd>
                  </div>
                </dl>
                {totals.seconds > 0 && totals.unknownLengths > 0 && (
                  <p className="mt-1 text-xs text-muted-foreground">
                    Plus {totals.unknownLengths} movement{totals.unknownLengths === 1 ? '' : 's'} with no length yet.
                  </p>
                )}
                {warnings.length > 0 && (
                  <ul className="mt-4 space-y-2 border-t border-border pt-4 text-sm text-muted-foreground">
                    {warnings.map((warning) => (
                      <li key={warning}>{warning}</li>
                    ))}
                  </ul>
                )}
                {queue.length > 1 && (
                  <Button type="button" variant="outline" className="mt-4 w-full" onClick={() => play(queue[0], queue)}>
                    <Play aria-hidden="true" />
                    Play it in order
                  </Button>
                )}
                <div className="mt-4 border-t border-border pt-4">
                  {step === 'movements' && (
                    <Button type="button" className="w-full" onClick={() => go('band')}>
                      Next: your band
                    </Button>
                  )}
                  {step === 'band' && (
                    <Button type="button" className="w-full" onClick={() => go('review')}>
                      Next: review and send
                    </Button>
                  )}
                  {step === 'review' && (
                    <p className="text-sm text-muted-foreground">Read it over, then send it or save it for later below.</p>
                  )}
                </div>
              </div>
              <p className="mt-3 text-sm text-muted-foreground">
                Saved in this browser as you go. Keep browsing{' '}
                <Link href="/shows" className="font-medium text-foreground underline underline-offset-4">
                  shows
                </Link>{' '}
                and{' '}
                <Link href="/arrangements" className="font-medium text-foreground underline underline-offset-4">
                  arrangements
                </Link>
                : “Add to show” puts a movement here.
              </p>
            </aside>
          </div>
        </>
      )}

      <CatalogDrawer open={drawerOpen} onOpenChange={setDrawerOpen} onRequestCustom={openCustom} />
      <CustomPieceDialog
        open={customOpen}
        onOpenChange={setCustomOpen}
        initial={customInitial}
        editing={false}
        onSave={(brief) => cartActions.addCustom(brief, 'builder')}
      />
    </div>
  )
}

function EmptyBuild({ onBrowse, onCustom }: { onBrowse: () => void; onCustom: () => void }) {
  const ways = [
    {
      title: 'Start from a whole show',
      body: 'Open any show and choose “Use this whole show”. Every part lands here as its own movement, ready to swap or change.',
    },
    {
      title: 'Mix movements',
      body: 'Take the opener from one show and the closer from another. Every arrangement in the catalog is available on its own.',
    },
    {
      title: 'Add music we have not written yet',
      body: 'Name a song and we write it for your band, alongside the movements you picked.',
    },
  ]
  return (
    <div className="mt-10">
      <div className="rounded-lg border border-border bg-card p-6 shadow-sm sm:p-8">
        <ListMusic className="h-8 w-8 text-brand-midnight" aria-hidden="true" />
        <h2 className="mt-4 font-heading text-2xl font-bold text-foreground">Your show is empty</h2>
        <p className="mt-2 max-w-prose text-muted-foreground">
          Add a first movement to get going. You can listen to everything before you add it.
        </p>
        <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
          <Button type="button" size="lg" onClick={onBrowse}>
            <Plus aria-hidden="true" />
            Add from the catalog
          </Button>
          <Button type="button" size="lg" variant="outline" onClick={onCustom}>
            <Sparkles aria-hidden="true" />
            Add a new custom piece
          </Button>
          <Button size="lg" variant="outline" asChild>
            <Link href="/shows">View our shows</Link>
          </Button>
        </div>
      </div>
      <ul className="mt-8 grid gap-6 md:grid-cols-3">
        {ways.map((way) => (
          <li key={way.title}>
            <h3 className="font-heading text-lg font-bold text-foreground">{way.title}</h3>
            <p className="mt-1 text-sm leading-relaxed text-muted-foreground">{way.body}</p>
          </li>
        ))}
      </ul>
    </div>
  )
}
