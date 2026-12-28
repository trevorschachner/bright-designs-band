'use client'

import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { ARRANGEMENT_SCENES, type ArrangementScene } from '@/lib/validation/enums'
import { newCustomBriefSchema, type NewCustomBrief } from '@/lib/validation/show-requests'
import { Field, selectClass } from './fields'

export const EMPTY_BRIEF: NewCustomBrief = { songTitle: '', artist: '', link: '', notes: '', role: null }

/**
 * A new custom piece: music we would write for this band. Only what a
 * director knows at this point: the song, who it is by, an optional link to a
 * recording, and what they have in mind. No uploads.
 */
export function CustomPieceDialog({
  open,
  onOpenChange,
  initial,
  editing,
  onSave,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  initial: NewCustomBrief
  /** True when changing a piece already in the build. */
  editing: boolean
  onSave: (brief: NewCustomBrief) => void
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
        {open && <CustomPieceForm initial={initial} editing={editing} onSave={onSave} onClose={() => onOpenChange(false)} />}
      </DialogContent>
    </Dialog>
  )
}

function CustomPieceForm({
  initial,
  editing,
  onSave,
  onClose,
}: {
  initial: NewCustomBrief
  editing: boolean
  onSave: (brief: NewCustomBrief) => void
  onClose: () => void
}) {
  const [brief, setBrief] = useState<NewCustomBrief>(initial)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const set = (patch: Partial<NewCustomBrief>) => setBrief((current) => ({ ...current, ...patch }))

  const submit = (event: React.FormEvent) => {
    event.preventDefault()
    // The dialog's form must not submit a form it happens to be rendered inside.
    event.stopPropagation()
    const parsed = newCustomBriefSchema.safeParse(brief)
    if (!parsed.success) {
      setErrors(Object.fromEntries(parsed.error.issues.map((issue) => [String(issue.path[0]), issue.message])))
      return
    }
    onSave(parsed.data)
    onClose()
  }

  return (
    <form onSubmit={submit} noValidate className="space-y-5">
      <DialogHeader>
        <DialogTitle>{editing ? 'Edit this custom piece' : 'Add a new custom piece'}</DialogTitle>
        <DialogDescription>
          Music that is not in our catalog yet. We write it for your band and quote it with the rest of your show.
        </DialogDescription>
      </DialogHeader>
      <Field id="custom-song" label="Song or piece" error={errors.songTitle}>
        <Input
          id="custom-song"
          value={brief.songTitle}
          onChange={(event) => set({ songTitle: event.target.value })}
          maxLength={200}
          autoFocus
          aria-invalid={Boolean(errors.songTitle)}
          aria-describedby={errors.songTitle ? 'custom-song-error' : undefined}
        />
      </Field>
      <div className="grid gap-5 sm:grid-cols-2">
        <Field id="custom-artist" label="Artist or composer" optional>
          <Input id="custom-artist" value={brief.artist} onChange={(event) => set({ artist: event.target.value })} maxLength={200} />
        </Field>
        <Field id="custom-role" label="Where it goes" optional>
          <select
            id="custom-role"
            className={selectClass}
            value={brief.role ?? ''}
            onChange={(event) => set({ role: (event.target.value || null) as ArrangementScene | null })}
          >
            <option value="">Not sure yet</option>
            {ARRANGEMENT_SCENES.map((scene) => (
              <option key={scene} value={scene}>
                {scene}
              </option>
            ))}
          </select>
        </Field>
      </div>
      <Field id="custom-link" label="Link to a recording" optional error={errors.link} hint="YouTube, Spotify or anywhere we can hear it.">
        <Input
          id="custom-link"
          type="url"
          inputMode="url"
          placeholder="https://"
          value={brief.link}
          onChange={(event) => set({ link: event.target.value })}
          maxLength={500}
          aria-invalid={Boolean(errors.link)}
          aria-describedby={errors.link ? 'custom-link-error' : 'custom-link-hint'}
        />
      </Field>
      <Field id="custom-notes" label="What you have in mind" optional>
        <Textarea
          id="custom-notes"
          value={brief.notes}
          onChange={(event) => set({ notes: event.target.value })}
          maxLength={2000}
          rows={4}
          placeholder="Which part of the song, the mood, a soloist to feature, how long."
        />
      </Field>
      <DialogFooter className="gap-2">
        <Button type="button" variant="outline" onClick={onClose}>
          Cancel
        </Button>
        <Button type="submit">{editing ? 'Save' : 'Add to your show'}</Button>
      </DialogFooter>
    </form>
  )
}
