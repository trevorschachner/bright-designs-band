'use client'

import Link from 'next/link'
import { useMemo } from 'react'
import { Pause, Play } from 'lucide-react'
import { useAudioActions, useAudioState } from '@/components/features/audio/AudioProvider'
import { toPlayable, type AudioTrack } from '@/components/features/audio-player'
import { AddToShowButton } from '@/components/features/build/AddToShowButton'
import { PerusalScoreButton } from '@/components/features/scores/PerusalScoreButton'
import { SourcePieces } from '@/components/features/source-pieces'
import type { BuildArrangement } from '@/lib/build/types'
import type { PublicPiece } from '@/lib/pieces/credits'
import type { PerusalScoreKind } from '@/lib/services/arrangements'
import { arrangementContactHref, contactHref } from '@/lib/contact-link'
import { cn } from '@/lib/utils'

export type ShowPart = {
  id: number
  slug: string
  title: string
  composer: string | null
  /** "Opener · Grade 3-4 · 1:20 · Large Ensemble", already formatted. */
  meta: string
  /** "Winds: … · Percussion: …", or null with no arrangers on file. */
  credits: string | null
  description: string | null
  pieces: readonly PublicPiece[]
  /** The playable track, or null when the part has no audio. */
  track: AudioTrack | null
  /** The part as the show builder takes it; with it the row offers "Add to show". */
  build?: BuildArrangement
  /** With it the row offers the part's perusal score. */
  perusalScore?: PerusalScoreKind
}

const linkClass =
  'inline-flex min-h-11 items-center text-sm font-medium text-foreground underline underline-offset-4 decoration-muted-foreground/50 hover:decoration-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-sm'

/**
 * The show's parts as one numbered track list: each row plays in place
 * (through the site-wide player, which shows progress) and carries the
 * part's details, credits and links (title and meta only when `compact`).
 */
export function ShowParts({
  parts,
  showTitle,
  compact = false,
  currentId,
}: {
  parts: ShowPart[]
  showTitle: string
  /** Title and meta only: for listing a show's parts on one part's page. */
  compact?: boolean
  /** The part whose page this is: marked, not linked. */
  currentId?: number
}) {
  const { play, cue } = useAudioActions()
  const { track: loaded, playing } = useAudioState()
  const queue = useMemo(() => parts.flatMap((p) => (p.track ? [toPlayable(p.track, showTitle)] : [])), [parts, showTitle])

  return (
    <ol className="divide-y divide-border border-y border-border">
      {parts.map((part, index) => {
        const item = part.track ? (queue.find((q) => q.src === part.track!.url) ?? null) : null
        const isLoaded = item !== null && loaded?.src === item.src
        const isPlaying = isLoaded && playing
        return (
          <li
            key={part.id}
            className={cn('flex gap-3 sm:gap-4', compact ? 'py-3 items-center' : 'py-4', isLoaded && 'bg-action/10 -mx-3 px-3 sm:-mx-4 sm:px-4')}
          >
            {item ? (
              <button
                type="button"
                // Always hand over this list's queue, so playback runs on into the
                // next part even when the track was cued by another player on the
                // page as a one-track queue. Same src: no restart, position kept.
                onClick={() => (isPlaying ? cue(item, queue) : play(item, queue))}
                aria-label={`${isPlaying ? 'Pause' : 'Play'} ${part.title}`}
                className="shrink-0 w-11 h-11 rounded-full bg-action text-action-foreground flex items-center justify-center transition-transform active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
              >
                {isPlaying ? <Pause className="w-4 h-4 fill-current" /> : <Play className="w-4 h-4 ml-0.5 fill-current" />}
              </button>
            ) : (
              <span
                aria-hidden="true"
                className="shrink-0 w-11 h-11 rounded-full bg-muted text-muted-foreground flex items-center justify-center text-sm font-semibold tabular-nums"
              >
                {index + 1}
              </span>
            )}
            <div className="min-w-0 flex-1">
              <h3 className={cn(compact ? 'text-base' : 'text-lg', 'font-heading font-bold leading-snug text-foreground')}>
                {item && <span className="mr-2 font-normal text-muted-foreground tabular-nums">{index + 1}</span>}
                {part.id === currentId ? (
                  <span aria-current="page">
                    {part.title} <span className="text-sm font-normal text-muted-foreground">(this page)</span>
                  </span>
                ) : (
                  <Link
                    href={`/arrangements/${part.slug}`}
                    className="hover:underline underline-offset-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-sm"
                  >
                    {part.title}
                  </Link>
                )}
              </h3>
              {part.meta && <p className="mt-0.5 text-sm text-muted-foreground">{part.meta}</p>}
              {!compact && part.credits && <p className="mt-0.5 text-sm text-muted-foreground">{part.credits}</p>}
              {!compact && <SourcePieces part={part} pieces={part.pieces} className="mt-1" />}
              {!compact && part.description && <p className="mt-2 text-sm leading-relaxed text-muted-foreground max-w-prose">{part.description}</p>}
              {!compact && (
                <div className="mt-1 flex flex-wrap items-center gap-x-5 gap-y-1">
                  {part.build && <AddToShowButton arrangement={part.build} source="show-page" />}
                  <PerusalScoreButton
                    slug={part.slug}
                    title={part.title}
                    showTitle={showTitle}
                    kind={part.perusalScore}
                    size="sm"
                    className="h-11"
                  />
                  <Link href={arrangementContactHref(part.title)} className={linkClass}>
                    Ask about this arrangement
                  </Link>
                  <Link href={contactHref(`Score: ${part.title}`)} className={linkClass}>
                    Ask for the score
                  </Link>
                </div>
              )}
            </div>
          </li>
        )
      })}
    </ol>
  )
}
