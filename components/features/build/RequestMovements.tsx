'use client'

import Link from 'next/link'
import { useMemo } from 'react'
import { Music, Pause, Play, Sparkles } from 'lucide-react'
import { useAudioActions, useAudioState, type AudioTrack } from '@/components/features/audio/AudioProvider'
import { describeLine } from '@/lib/build/describe'
import type { RequestLine } from '@/lib/services/show-requests'
import { cn } from '@/lib/utils'
import { LINE_STATUS_LABELS, type LineStatus } from '@/lib/validation/show-requests'

const STATUS_STYLE: Record<LineStatus, string> = {
  pending: 'bg-muted text-foreground',
  accepted: 'bg-success/10 text-success',
  needs_quote: 'bg-secondary text-secondary-foreground',
  not_possible: 'bg-destructive/10 text-destructive',
}

/**
 * A stored build's movements on the director's private page: each plays in
 * place (when the part is still in the catalog and has audio), and shows what
 * was asked for, where it stands and any note from the team.
 */
export function RequestMovements({ lines, showStatus }: { lines: RequestLine[]; showStatus: boolean }) {
  const { play, pause } = useAudioActions()
  const { track: loaded, playing } = useAudioState()
  const queue = useMemo<AudioTrack[]>(
    () =>
      lines.flatMap((line) =>
        line.audioUrl ? [{ src: line.audioUrl, title: line.title, showTitle: line.showTitle ?? undefined, arrangementId: line.arrangementId ?? undefined }] : []
      ),
    [lines]
  )

  return (
    <ol className="divide-y divide-border border-y border-border">
      {lines.map((line, index) => {
        const d = describeLine(line)
        const track = line.audioUrl ? queue.find((t) => t.src === line.audioUrl) : undefined
        const isPlaying = Boolean(track) && playing && loaded?.src === track!.src
        return (
          <li key={line.id} className="flex gap-3 py-4 sm:gap-4">
            {track ? (
              <button
                type="button"
                onClick={() => (isPlaying ? pause() : play(track, queue))}
                aria-label={`${isPlaying ? 'Pause' : 'Play'} ${line.title}`}
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-action text-action-foreground transition-colors hover:bg-action/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
              >
                {isPlaying ? <Pause className="h-4 w-4 fill-current" /> : <Play className="ml-0.5 h-4 w-4 fill-current" />}
              </button>
            ) : (
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-muted text-muted-foreground" aria-hidden="true">
                {line.kind === 'new_custom' ? <Sparkles className="h-4 w-4" /> : <Music className="h-4 w-4" />}
              </span>
            )}
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-start justify-between gap-x-3 gap-y-1">
                <h3 className="font-heading text-lg font-bold leading-snug text-foreground">
                  <span className="mr-2 font-normal tabular-nums text-muted-foreground">{index + 1}</span>
                  {line.slug ? (
                    <Link href={`/arrangements/${line.slug}`} className="rounded-sm underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
                      {line.title}
                    </Link>
                  ) : (
                    line.title
                  )}
                </h3>
                {showStatus && (
                  <span className={cn('rounded-full px-2.5 py-0.5 text-xs font-semibold', STATUS_STYLE[line.lineStatus])}>
                    {LINE_STATUS_LABELS[line.lineStatus]}
                  </span>
                )}
              </div>
              <p className="mt-0.5 text-sm text-muted-foreground">
                {[d.kind === 'new_custom' ? 'New custom piece' : null, d.role, d.length, d.detail].filter(Boolean).join(' · ')}
              </p>
              {d.link && (
                <p className="mt-1 break-all text-sm">
                  <a href={d.link} target="_blank" rel="noreferrer noopener nofollow" className="text-foreground underline underline-offset-4">
                    {d.link}
                  </a>
                </p>
              )}
              {d.notes && <p className="mt-1 whitespace-pre-wrap text-sm text-muted-foreground">{d.notes}</p>}
              {d.changes.length > 0 && (
                <ul className="mt-2 space-y-1">
                  {d.changes.map((change) => (
                    <li key={change.label} className="text-sm text-foreground">
                      <span className="font-medium">{change.label}</span>
                      {change.note && <span className="whitespace-pre-wrap text-muted-foreground">: {change.note}</span>}
                    </li>
                  ))}
                </ul>
              )}
              {line.clientNote && (
                <p className="mt-3 rounded-md bg-muted/30 p-3 text-sm text-foreground">
                  <span className="font-semibold">From Bright Designs: </span>
                  <span className="whitespace-pre-wrap">{line.clientNote}</span>
                </p>
              )}
            </div>
          </li>
        )
      })}
    </ol>
  )
}
