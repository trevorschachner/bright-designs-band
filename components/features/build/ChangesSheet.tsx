'use client'

import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { Sheet, SheetContent, SheetDescription, SheetFooter, SheetHeader, SheetTitle } from '@/components/ui/sheet'
import { Textarea } from '@/components/ui/textarea'
import { CHANGE_KINDS, CHANGE_LABELS, type ChangeKind, type ChangeRequest } from '@/lib/validation/show-requests'

type Draft = Record<ChangeKind, { on: boolean; note: string }>

const toDraft = (changes: ChangeRequest[]): Draft =>
  Object.fromEntries(
    CHANGE_KINDS.map((kind) => {
      const existing = changes.find((change) => change.kind === kind)
      return [kind, { on: Boolean(existing), note: existing?.note ?? '' }]
    })
  ) as Draft

/**
 * "Request changes" for one movement: tick what should change and say how.
 * Each kind can be asked for once; the note is what the team reads when they
 * quote it. Nothing is saved until "Save changes".
 */
export function ChangesSheet({
  title,
  changes,
  open,
  onOpenChange,
  onSave,
}: {
  title: string
  changes: ChangeRequest[]
  open: boolean
  onOpenChange: (open: boolean) => void
  onSave: (changes: ChangeRequest[]) => void
}) {
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="right" className="flex w-full flex-col gap-0 overflow-y-auto p-0 sm:max-w-lg">
        {/* Remounted on each open so it always starts from the saved changes. */}
        {open && <ChangesForm title={title} changes={changes} onSave={onSave} onClose={() => onOpenChange(false)} />}
      </SheetContent>
    </Sheet>
  )
}

function ChangesForm({
  title,
  changes,
  onSave,
  onClose,
}: {
  title: string
  changes: ChangeRequest[]
  onSave: (changes: ChangeRequest[]) => void
  onClose: () => void
}) {
  const [draft, setDraft] = useState<Draft>(() => toDraft(changes))
  const set = (kind: ChangeKind, patch: Partial<Draft[ChangeKind]>) =>
    setDraft((current) => ({ ...current, [kind]: { ...current[kind], ...patch } }))

  const save = () => {
    onSave(CHANGE_KINDS.filter((kind) => draft[kind].on).map((kind) => ({ kind, note: draft[kind].note.trim() })))
    onClose()
  }

  return (
    <>
      <SheetHeader className="border-b border-border p-6 pr-14 text-left">
        <SheetTitle>Changes to {title}</SheetTitle>
        <SheetDescription>
          Tick what you would change and tell us how. We will say what is possible and what it costs before any work
          starts.
        </SheetDescription>
      </SheetHeader>
      <ul className="flex-1 divide-y divide-border px-6">
        {CHANGE_KINDS.map((kind) => {
          const { label, hint } = CHANGE_LABELS[kind]
          const id = `change-${kind}`
          return (
            <li key={kind} className="py-4">
              <div className="flex items-start gap-3">
                <Checkbox
                  id={id}
                  checked={draft[kind].on}
                  onCheckedChange={(checked) => set(kind, { on: checked === true })}
                  className="mt-0.5 h-5 w-5"
                />
                <label htmlFor={id} className="cursor-pointer text-[0.9375rem] font-medium leading-snug text-foreground">
                  {label}
                </label>
              </div>
              {draft[kind].on && (
                <Textarea
                  aria-label={`${label}: details`}
                  value={draft[kind].note}
                  onChange={(event) => set(kind, { note: event.target.value })}
                  placeholder={hint}
                  maxLength={1000}
                  rows={3}
                  className="mt-3"
                />
              )}
            </li>
          )
        })}
      </ul>
      <SheetFooter className="sticky bottom-0 gap-2 border-t border-border bg-background p-6">
        <Button type="button" variant="outline" onClick={onClose}>
          Cancel
        </Button>
        <Button type="button" onClick={save}>
          Save changes
        </Button>
      </SheetFooter>
    </>
  )
}
