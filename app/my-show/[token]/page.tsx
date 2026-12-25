import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { KeepBuildingButton } from '@/components/features/build/KeepBuildingButton'
import { RequestMovements } from '@/components/features/build/RequestMovements'
import { Button } from '@/components/ui/button'
import { bandSizeLabel, serviceLabels } from '@/lib/build/describe'
import { gradeLabel } from '@/lib/display'
import { TEAM_REPLY_ADDRESS } from '@/lib/email/recipients'
import { getRequestByToken } from '@/lib/services/show-requests'
import { REQUEST_STATUS_LABELS } from '@/lib/validation/show-requests'

/**
 * A director's private page for one build (#84): /my-show/<token>.
 *
 * The token in the URL is the only key: the request is looked up by its
 * sha-256, and a wrong, malformed or archived link is a plain 404. Rendered
 * per request and never cached or indexed; the page sends no referrer, so
 * following a link out of it does not leak the address.
 *
 * A draft can be opened in the builder and sent. A sent build is read-only
 * here: it shows where each movement stands and what the team wrote back.
 */
export const dynamic = 'force-dynamic'

export const metadata: Metadata = {
  title: 'Your show build | Bright Designs',
  robots: { index: false, follow: false, nocache: true, googleBot: { index: false, follow: false } },
  referrer: 'no-referrer',
}

const dateFormat = new Intl.DateTimeFormat('en-US', { dateStyle: 'long', timeZone: 'America/New_York' })

export default async function MyShowPage({
  params,
  searchParams,
}: {
  params: Promise<{ token: string }>
  searchParams: Promise<{ sent?: string | string[] }>
}) {
  const { token } = await params
  const request = await getRequestByToken(token)
  if (!request) notFound()

  const justSent = (await searchParams).sent === '1' && request.status === 'submitted'
  const isDraft = request.status === 'draft'
  const status = REQUEST_STATUS_LABELS[request.status]
  const reference = request.id.slice(0, 8).toUpperCase()
  const when = request.submittedAt ?? request.createdAt
  const lost = request.lines.filter((line) => line.kind === 'arrangement' && line.arrangementId === null).length
  const replyHref = `mailto:${TEAM_REPLY_ADDRESS}?subject=${encodeURIComponent(`Show build ${reference}${request.school ? `: ${request.school}` : ''}`)}`

  const facts: [string, string | null][] = [
    ['Name', [request.directorName, request.directorRole].filter(Boolean).join(', ') || null],
    ['Email', request.directorEmail],
    ['School or group', request.school],
    ['Season', request.season ? `Fall ${request.season}` : null],
    ['Band', bandSizeLabel(request.bandSize)],
    ['Level', gradeLabel(request.level)],
    ['Services', serviceLabels(request.services).join(', ') || null],
    ['Target length', request.targetRuntime],
    ['Music needed by', request.deadline],
    ['Notes', request.notes],
  ]

  return (
    <div className="plus-container py-10 sm:py-14">
      <div className="max-w-3xl">
        <p className="text-sm text-muted-foreground">
          Build {reference} · {isDraft ? 'saved' : 'sent'} {dateFormat.format(new Date(when))}
        </p>
        <h1 className="plus-h1 mt-2">{isDraft ? 'Your saved build' : justSent ? 'We have your build' : 'Your show build'}</h1>

        <div className="mt-6 rounded-lg border border-border bg-muted/30 p-5" role="status">
          <p className="text-sm font-semibold text-foreground">{status.label}</p>
          <p className="mt-1 text-foreground">{status.director}</p>
          {justSent && (
            <p className="mt-2 text-sm text-muted-foreground">
              We are emailing this link to {request.directorEmail}. Bookmark this page in case the email does not arrive. It is private to you and it does not expire: come back
              any time to see where each movement stands.
            </p>
          )}
        </div>

        {isDraft && (
          <div className="mt-6 space-y-3">
            <KeepBuildingButton request={request} token={token} />
            <p className="text-sm text-muted-foreground">
              Opens the builder with these movements, where you can change them and send the build to us.
              {lost > 0 && ` ${lost} movement${lost === 1 ? ' is' : 's are'} no longer in our catalog and will be left out.`}
            </p>
          </div>
        )}

        <section className="mt-10" aria-labelledby="movements-heading">
          <h2 id="movements-heading" className="mb-3 font-heading text-2xl font-bold text-foreground">
            Movements
          </h2>
          <RequestMovements lines={request.lines} showStatus={!isDraft} />
        </section>

        <section className="mt-10" aria-labelledby="band-heading">
          <h2 id="band-heading" className="mb-3 font-heading text-2xl font-bold text-foreground">
            You and your band
          </h2>
          <dl className="divide-y divide-border border-y border-border">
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

        {!isDraft && (
          <section className="mt-10" aria-labelledby="reply-heading">
            <h2 id="reply-heading" className="font-heading text-2xl font-bold text-foreground">
              Something changed?
            </h2>
            <p className="mt-2 max-w-prose text-muted-foreground">
              A sent build cannot be edited here. Write to us and we will update it: a different movement, a new band
              size, a question about the quote.
            </p>
            <div className="mt-4 flex flex-col gap-3 sm:flex-row">
              <Button variant="outline" asChild>
                <a href={replyHref}>Reply to the team</a>
              </Button>
              <Button variant="outline" asChild>
                <Link href="/build">Start another build</Link>
              </Button>
            </div>
          </section>
        )}
      </div>
    </div>
  )
}
