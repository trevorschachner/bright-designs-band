'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useRef, useState } from 'react'
import { Turnstile, type TurnstileHandle } from '@/components/forms/turnstile'
import { Button } from '@/components/ui/button'
import { saveDraft, submitShowRequest } from '@/lib/build/actions'
import { toLineInputs, type CartState } from '@/lib/build/cart'
import { bandSizeLabel, serviceLabels } from '@/lib/build/describe'
import type { RequestResult } from '@/lib/build/requests'
import { buildTotals } from '@/lib/build/summary'
import { cartActions } from '@/lib/build/use-cart'
import { clock, gradeLabel } from '@/lib/display'
import { trackClientEvent } from '@/lib/observability/track'
import { visitorAttribution } from '@/lib/page-trail'
import { CHANGE_LABELS } from '@/lib/validation/show-requests'

type Failure = Extract<RequestResult, { ok: false }>

/** A failed send or save, in words. Field errors are shown on their fields; this is the line by the button. */
function failureMessage(failure: Failure): string {
  switch (failure.error) {
    case 'invalid':
      return failure.issues?.some((issue) => issue.path.startsWith('lines'))
        ? failure.issues.find((issue) => issue.path.startsWith('lines'))!.message + '. Remove it from your movements and try again.'
        : 'A few details are missing. Check the fields marked above.'
    case 'rate_limited': {
      const minutes = Math.max(1, Math.ceil((failure.retryAfterSeconds ?? 60) / 60))
      return `That is a lot of tries in a short time. Wait ${minutes} minute${minutes === 1 ? '' : 's'} and try again. Your show is still saved in this browser.`
    }
    case 'verification':
      return 'We could not confirm you are a person. Wait for the check below to finish, then try again.'
    case 'already_sent':
      return 'This build was already sent to us. Open your private link to see where it stands.'
    default:
      return 'Something went wrong on our side and your show was not sent. It is still saved in this browser: try again, or email hello@brightdesigns.band.'
  }
}

/**
 * "Review and send": the whole build read back, then two ways out. "Send to
 * the team" needs a name, an email and a school. "Save and email me the
 * link" needs only the email, sends us nothing, and lets the director keep
 * building from any device.
 */
export function ReviewStep({
  cart,
  onFieldErrors,
  onEdit,
}: {
  cart: CartState
  /** Field errors from the server (`plan.name` → message), shown by the band form. */
  onFieldErrors: (errors: Record<string, string>) => void
  onEdit: (step: 'movements' | 'band') => void
}) {
  const router = useRouter()
  const turnstileRef = useRef<TurnstileHandle>(null)
  const [turnstileToken, setTurnstileToken] = useState<string | null>(null)
  const [busy, setBusy] = useState<'submit' | 'draft' | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [saved, setSaved] = useState<{ token: string; emailed: boolean } | null>(null)

  const { plan, lines } = cart
  const totals = buildTotals(lines)
  const band = bandSizeLabel(plan.bandSize)
  const services = serviceLabels(plan.services)
  const blocked = lines.some((line) => line.kind === 'arrangement' && line.unavailable)
  const facts: [string, string | null][] = [
    ['Name', plan.name.trim() || null],
    ['Email', plan.email.trim() || null],
    ['School or group', plan.school.trim() || null],
    ['Role', plan.directorRole.trim() || null],
    ['Season', `Fall ${plan.season}`],
    ['Band', band],
    ['Level', gradeLabel(plan.level)],
    ['Services', services.join(', ') || null],
    ['Target length', plan.targetRuntime.trim() || null],
    ['Music needed by', plan.deadline || null],
    ['Notes', plan.notes.trim() || null],
  ]

  const send = async (mode: 'submit' | 'draft') => {
    if (busy) return
    setError(null)
    setSaved(null)
    if (turnstileToken === null) {
      setError('One moment: we are still checking that you are a person. Try again in a few seconds.')
      return
    }
    setBusy(mode)
    try {
      const input = {
        lines: toLineInputs(cart),
        plan,
        draftToken: cart.draftToken,
        attribution: await visitorAttribution(),
        turnstileToken,
      }
      const result = await (mode === 'submit' ? submitShowRequest(input) : saveDraft(input))
      if (!result.ok) {
        const fieldErrors = Object.fromEntries(
          (result.issues ?? []).filter((issue) => issue.path.startsWith('plan.')).map((issue) => [issue.path, issue.message])
        )
        onFieldErrors(fieldErrors)
        if (result.error === 'already_sent') cartActions.setDraftToken(null)
        setError(failureMessage(result))
        if (Object.keys(fieldErrors).length > 0) onEdit('band')
        return
      }
      onFieldErrors({})
      if (mode === 'submit') {
        trackClientEvent('build.submitted', {
          lines: lines.length,
          newCustom: lines.filter((line) => line.kind === 'new_custom').length,
          changes: lines.reduce((sum, line) => sum + (line.kind === 'arrangement' ? line.changes.length : 0), 0),
        })
        cartActions.clear()
        router.push(`/my-show/${result.data.token}?sent=1`)
        return
      }
      trackClientEvent('build.draft_saved', { lines: lines.length })
      cartActions.setDraftToken(result.data.token)
      setSaved({ token: result.data.token, emailed: result.data.created })
    } catch {
      setError(failureMessage({ ok: false, error: 'failed' }))
    } finally {
      // A Turnstile token can be redeemed once.
      turnstileRef.current?.reset()
      setBusy(null)
    }
  }

  return (
    <div className="space-y-10">
      <section aria-labelledby="review-movements">
        <div className="flex items-baseline justify-between gap-4">
          <h2 id="review-movements" className="font-heading text-xl font-bold text-foreground">
            Your movements
          </h2>
          <Button type="button" variant="link" className="h-auto p-0" onClick={() => onEdit('movements')}>
            Change the movements
          </Button>
        </div>
        <ol className="mt-3 divide-y divide-border border-y border-border">
          {lines.map((line, index) => (
            <li key={line.key} className="py-3">
              <p className="font-medium text-foreground">
                <span className="mr-2 tabular-nums text-muted-foreground">{index + 1}</span>
                {line.kind === 'arrangement' ? line.title : line.songTitle}
              </p>
              <p className="text-sm text-muted-foreground">
                {line.kind === 'arrangement'
                  ? [line.scene, line.durationSeconds ? clock(line.durationSeconds) : null, line.showTitle ? `from ${line.showTitle}` : null].filter(Boolean).join(' · ')
                  : ['New custom piece', line.role, line.artist].filter(Boolean).join(' · ')}
              </p>
              {line.kind === 'arrangement' &&
                line.changes.map((change) => (
                  <p key={change.kind} className="mt-1 text-sm text-foreground">
                    <span className="font-medium">{CHANGE_LABELS[change.kind].label}</span>
                    {change.note && <span className="text-muted-foreground">: {change.note}</span>}
                  </p>
                ))}
              {line.kind === 'new_custom' && line.notes && <p className="mt-1 text-sm text-muted-foreground">{line.notes}</p>}
            </li>
          ))}
        </ol>
        {totals.seconds > 0 && (
          <p className="mt-2 text-sm text-muted-foreground">
            {clock(totals.seconds)} of music{totals.unknownLengths > 0 ? `, plus ${totals.unknownLengths} with no length yet` : ''}.
          </p>
        )}
      </section>

      <section aria-labelledby="review-band">
        <div className="flex items-baseline justify-between gap-4">
          <h2 id="review-band" className="font-heading text-xl font-bold text-foreground">
            You and your band
          </h2>
          <Button type="button" variant="link" className="h-auto p-0" onClick={() => onEdit('band')}>
            Change these details
          </Button>
        </div>
        <dl className="mt-3 divide-y divide-border border-y border-border">
          {facts
            .filter(([, value]) => value)
            .map(([label, value]) => (
              <div key={label} className="grid gap-1 py-3 sm:grid-cols-[11rem_1fr] sm:gap-4">
                <dt className="text-sm text-muted-foreground">{label}</dt>
                <dd className="whitespace-pre-wrap break-words text-sm text-foreground">{value}</dd>
              </div>
            ))}
        </dl>
      </section>

      <section aria-labelledby="review-send" className="rounded-lg border border-border bg-muted/30 p-5 sm:p-6">
        <h2 id="review-send" className="font-heading text-xl font-bold text-foreground">
          Send it to us
        </h2>
        <p className="mt-2 max-w-prose text-sm text-muted-foreground">
          Sending is not an order and costs nothing. We read every movement and write back within 24 hours with questions
          or a quote. The price depends on the music you chose, the changes you asked for, your band size and the
          services you need.
        </p>
        <Turnstile ref={turnstileRef} onToken={setTurnstileToken} className="mt-4" />
        {blocked && (
          <p className="mt-4 text-sm text-destructive">One movement is no longer in our catalog. Remove it to send your show.</p>
        )}
        {error && (
          <p role="alert" className="mt-4 text-sm text-destructive">
            {error}
          </p>
        )}
        {saved && (
          <p role="status" className="mt-4 rounded-md bg-success/10 p-3 text-sm text-success">
            Saved. {saved.emailed ? `We are emailing the link to ${plan.email.trim()}. Keep it somewhere safe in case the email does not arrive.` : 'Your link is the same as before.'}{' '}
            <Link href={`/my-show/${saved.token}`} className="font-medium underline underline-offset-4">
              Open your saved build
            </Link>
            . We have not seen it yet.
          </p>
        )}
        <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
          <Button type="button" size="lg" disabled={busy !== null || blocked || lines.length === 0} onClick={() => send('submit')}>
            {busy === 'submit' ? 'Sending…' : 'Send to the team'}
          </Button>
          <Button type="button" size="lg" variant="outline" disabled={busy !== null || blocked || lines.length === 0} onClick={() => send('draft')}>
            {busy === 'draft' ? 'Saving…' : 'Save and email me the link'}
          </Button>
        </div>
        <p className="mt-3 text-sm text-muted-foreground">
          Not ready? Saving sends us nothing. You get a private link to finish on any device.
        </p>
      </section>
    </div>
  )
}
