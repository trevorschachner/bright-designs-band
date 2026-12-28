'use client'

import Link from 'next/link'
import { useMemo, useState } from 'react'
import { ArrowDown, ArrowUp, GripVertical, Pause, Pencil, Play, Sparkles, Trash2, Music } from 'lucide-react'
import { useAudioActions, useAudioState, type AudioTrack } from '@/components/features/audio/AudioProvider'
import { Button } from '@/components/ui/button'
import type { CartLine } from '@/lib/build/cart'
import { cartActions } from '@/lib/build/use-cart'
import { durationLabel } from '@/lib/display'
import { cn } from '@/lib/utils'
import { CHANGE_LABELS, type NewCustomBrief } from '@/lib/validation/show-requests'
import { ChangesSheet } from './ChangesSheet'
import { CustomPieceDialog } from './CustomPieceDialog'

/** The build's playable lines as one queue, so a play runs on into the next movement. */
export function buildQueue(lines: CartLine[]): AudioTrack[] {
  return lines.flatMap((line) =>
    line.kind === 'arrangement' && line.audioUrl && !line.unavailable
      ? [{ src: line.audioUrl, title: line.title, showTitle: line.showTitle ?? undefined, arrangementId: line.arrangementId }]
      : []
  )
}

const lineTitle = (line: CartLine) => (line.kind === 'arrangement' ? line.title : line.songTitle)

function lineMeta(line: CartLine): string {
  if (line.kind === 'new_custom') {
    return ['New custom piece', line.role, line.artist].filter(Boolean).join(' · ')
  }
  return [
    line.scene,
    line.durationSeconds ? durationLabel(line.durationSeconds) : null,
    line.showTitle ? `from ${line.showTitle}` : null,
    line.composer,
  ]
    .filter(Boolean)
    .join(' · ')
}

/**
 * The movements in the build, in the order the show runs. Reorder by
 * dragging a row or with the arrow buttons (keyboard and touch). Each row
 * plays in place, and carries its change requests.
 */
export function MovementList({ lines }: { lines: CartLine[] }) {
  const { play, pause } = useAudioActions()
  const { track: loaded, playing } = useAudioState()
  const queue = useMemo(() => buildQueue(lines), [lines])
  const [dragging, setDragging] = useState<number | null>(null)
  const [over, setOver] = useState<number | null>(null)
  const [changesFor, setChangesFor] = useState<string | null>(null)
  const [editing, setEditing] = useState<string | null>(null)
  const [announcement, setAnnouncement] = useState('')

  const move = (from: number, to: number) => {
    if (to < 0 || to >= lines.length || from === to) return
    cartActions.move(from, to)
    setAnnouncement(`${lineTitle(lines[from])} moved to position ${to + 1} of ${lines.length}.`)
  }

  const changesLine = lines.find((line) => line.key === changesFor && line.kind === 'arrangement')
  const editingLine = lines.find((line) => line.key === editing && line.kind === 'new_custom')

  return (
    <>
      <ol className="space-y-3">
        {lines.map((line, index) => {
          const title = lineTitle(line)
          const track = line.kind === 'arrangement' ? queue.find((t) => t.arrangementId === line.arrangementId) : undefined
          const isPlaying = Boolean(track) && playing && loaded?.src === track!.src
          const unavailable = line.kind === 'arrangement' && line.unavailable
          return (
            <li
              key={line.key}
              draggable
              onDragStart={(event) => {
                setDragging(index)
                event.dataTransfer.effectAllowed = 'move'
                event.dataTransfer.setData('text/plain', line.key)
              }}
              onDragOver={(event) => {
                if (dragging === null) return
                event.preventDefault()
                setOver(index)
              }}
              onDrop={(event) => {
                event.preventDefault()
                if (dragging !== null) move(dragging, index)
                setDragging(null)
                setOver(null)
              }}
              onDragEnd={() => {
                setDragging(null)
                setOver(null)
              }}
              className={cn(
                'rounded-lg border border-border bg-card text-card-foreground shadow-sm transition-shadow',
                dragging === index && 'opacity-50',
                over === index && dragging !== null && dragging !== index && 'ring-2 ring-ring',
                unavailable && 'border-destructive/50'
              )}
            >
              <div className="flex items-start gap-2 p-3 sm:gap-3 sm:p-4">
                <span className="hidden h-11 w-5 shrink-0 cursor-grab items-center justify-center text-muted-foreground sm:flex" aria-hidden="true">
                  <GripVertical className="h-4 w-4" />
                </span>
                {track ? (
                  <button
                    type="button"
                    onClick={() => (isPlaying ? pause() : play(track, queue))}
                    aria-label={`${isPlaying ? 'Pause' : 'Play'} ${title}`}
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
                  <h3 className="font-heading text-base font-bold leading-snug text-foreground sm:text-lg">
                    <span className="mr-2 font-normal tabular-nums text-muted-foreground">{index + 1}</span>
                    {line.kind === 'arrangement' && !unavailable ? (
                      <Link
                        href={`/arrangements/${line.slug}`}
                        className="rounded-sm underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                      >
                        {title}
                      </Link>
                    ) : (
                      title
                    )}
                  </h3>
                  <p className="mt-0.5 text-sm text-muted-foreground">{lineMeta(line)}</p>
                  {unavailable && (
                    <p className="mt-1 text-sm text-destructive">This is no longer in our catalog. Remove it to send your show.</p>
                  )}
                  {line.kind === 'new_custom' && line.notes && (
                    <p className="mt-1 line-clamp-2 text-sm text-muted-foreground">{line.notes}</p>
                  )}
                  {line.kind === 'arrangement' && line.changes.length > 0 && (
                    <ul className="mt-2 space-y-1">
                      {line.changes.map((change) => (
                        <li key={change.kind} className="text-sm text-foreground">
                          <span className="font-medium">{CHANGE_LABELS[change.kind].label}</span>
                          {change.note && <span className="text-muted-foreground">: {change.note}</span>}
                        </li>
                      ))}
                    </ul>
                  )}
                  <div className="mt-2 flex flex-wrap items-center gap-2">
                    {line.kind === 'arrangement' && !unavailable && (
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => setChangesFor(line.key)}
                        aria-label={`${line.changes.length > 0 ? `Edit changes (${line.changes.length})` : 'Request changes'} for ${title}`}
                      >
                        <Pencil aria-hidden="true" />
                        {line.changes.length > 0 ? `Edit changes (${line.changes.length})` : 'Request changes'}
                      </Button>
                    )}
                    {line.kind === 'new_custom' && (
                      <Button type="button" variant="outline" size="sm" onClick={() => setEditing(line.key)}>
                        <Pencil aria-hidden="true" />
                        Edit details
                      </Button>
                    )}
                  </div>
                </div>

                <div className="flex shrink-0 flex-col items-center sm:flex-row">
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="h-11 w-11"
                    disabled={index === 0}
                    onClick={() => move(index, index - 1)}
                    aria-label={`Move ${title} earlier`}
                  >
                    <ArrowUp aria-hidden="true" />
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="h-11 w-11"
                    disabled={index === lines.length - 1}
                    onClick={() => move(index, index + 1)}
                    aria-label={`Move ${title} later`}
                  >
                    <ArrowDown aria-hidden="true" />
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="h-11 w-11"
                    onClick={() => {
                      cartActions.remove(line.key)
                      setAnnouncement(`${title} removed.`)
                    }}
                    aria-label={`Remove ${title}`}
                  >
                    <Trash2 aria-hidden="true" />
                  </Button>
                </div>
              </div>
            </li>
          )
        })}
      </ol>
      <p className="sr-only" role="status" aria-live="polite">
        {announcement}
      </p>

      <ChangesSheet
        title={changesLine ? lineTitle(changesLine) : ''}
        changes={changesLine?.kind === 'arrangement' ? changesLine.changes : []}
        open={Boolean(changesLine)}
        onOpenChange={(open) => !open && setChangesFor(null)}
        onSave={(changes) => changesFor && cartActions.setChanges(changesFor, changes)}
      />
      <CustomPieceDialog
        open={Boolean(editingLine)}
        onOpenChange={(open) => !open && setEditing(null)}
        editing
        initial={
          editingLine?.kind === 'new_custom'
            ? { songTitle: editingLine.songTitle, artist: editingLine.artist, link: editingLine.link, notes: editingLine.notes, role: editingLine.role }
            : ({ songTitle: '', artist: '', link: '', notes: '', role: null } satisfies NewCustomBrief)
        }
        onSave={(brief) => editing && cartActions.updateCustom(editing, brief)}
      />
    </>
  )
}
