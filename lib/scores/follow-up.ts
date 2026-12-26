import type { NextRequest } from 'next/server'
import { TEAM_REPLY_ADDRESS } from '@/lib/email/recipients'
import { sendEmail } from '@/lib/email/service'
import { generateScoreLimitTemplate } from '@/lib/email/templates'
import { getPosthogKey } from '@/lib/env'
import { getEnv } from '@/lib/env.server'
import { syncPerusalScoresToAttio, type AttioScoreActivity } from '@/lib/integrations/attio'
import { trackServerEvent } from '@/lib/observability/events'
import { reportError } from '@/lib/observability/report-error'
import type { ScorePart } from '@/lib/services/perusal-scores'
import { SCORE_ROLE_LABELS } from '@/lib/validation/score-request'
import { recordEmailFailure, scoresOpened, scoresOpenedOn, type OpenedScore } from './daily-cap'
import type { ScoreViewer } from './pass'

/**
 * What happens after the response to a perusal score request (Next `after()`):
 * analytics, the Attio lead and the limit email. Nothing here rejects; a mail
 * or CRM outage is reported and the visitor never notices.
 */

const label = (score: OpenedScore) => (score.showTitle ? `${score.title} (${score.showTitle})` : score.title)

/** Runs one step; a failure is reported and does not stop the others. */
async function attempt(operation: string, step: () => Promise<unknown>): Promise<void> {
  try {
    await step()
  } catch (error) {
    await reportError(error, { operation })
  }
}

async function syncToAttio(viewer: ScoreViewer, activity: AttioScoreActivity): Promise<void> {
  const [firstName, ...rest] = viewer.name.split(/\s+/)
  const lead = { email: viewer.email, firstName, lastName: rest.join(' '), school: viewer.school }
  const result = await syncPerusalScoresToAttio(lead, activity, { apiKey: getEnv().ATTIO_API_KEY })
  if (result.status === 'failed') throw new Error(result.error)
}

export type ScoreVisit = {
  viewer: ScoreViewer
  part: ScorePart
  /** First time this visitor opened it today. */
  isNew: boolean
  /** See `visitSource`. */
  distinctId: string
  referrer: string | null
}

/** Every served score: `score.viewed`, and the lead's list of opened scores when this one is new today. */
export async function followUpView({ viewer, part, isNew, distinctId, referrer }: ScoreVisit): Promise<void> {
  // A part can be on several shows: the one it was opened from, else the first.
  const show = part.shows.find((s) => referrer === `/shows/${s.slug}`) ?? part.shows[0]
  await Promise.all([
    attempt('scores.track', () =>
      trackServerEvent(
        'score.viewed',
        {
          arrangementId: part.id,
          arrangementTitle: part.title,
          showId: show?.id ?? null,
          showSlug: show?.slug ?? null,
          showTitle: show?.title ?? null,
          referrer,
        },
        distinctId
      )
    ),
    isNew &&
      attempt('scores.attioOpened', async () => {
        const all = (await scoresOpened(viewer.email)).map(label)
        await syncToAttio(viewer, { opened: { latest: label({ title: part.title, showTitle: part.shows[0]?.title ?? null }), all } })
      }),
  ])
}

/**
 * A refusal the team should hear about: the email, tried again on a later
 * refusal if it fails (`emailAttempt`, bounded in ./daily-cap.ts), and on the
 * first attempt only, the "hit score limit" tag.
 */
export async function followUpCapHit(viewer: ScoreViewer, emailAttempt: number, now: Date): Promise<void> {
  await Promise.all([
    attempt('scores.limitEmail', async () => {
      const opened = (await scoresOpenedOn(viewer, now)).map(label)
      const result = await sendLimitEmail(viewer, opened)
      if (result.success) return
      await recordEmailFailure(viewer.email, now)
      throw new Error(`Limit email failed: ${result.error ?? 'unknown error'}`)
    }),
    emailAttempt === 1 && attempt('scores.attioLimit', () => syncToAttio(viewer, { hitLimit: true })),
  ])
}

async function sendLimitEmail(viewer: ScoreViewer, opened: string[]): Promise<{ success: boolean; error?: string }> {
  try {
    return await sendEmail({
      to: TEAM_REPLY_ADDRESS,
      replyTo: viewer.email,
      subject: `Perusal score limit reached: ${viewer.name}, ${viewer.school}`,
      ...generateScoreLimitTemplate({ ...viewer, role: SCORE_ROLE_LABELS[viewer.role], opened }),
    })
  } catch (error) {
    return { success: false, error: error instanceof Error ? error.message : String(error) }
  }
}

/**
 * Who opened the score, as PostHog knows them, and from which page. The id is
 * the one in posthog-js's own cookie, so the event joins their browsing; else
 * the id sent with the form; else the pass's random browser id.
 */
export function visitSource(request: NextRequest, viewer: ScoreViewer): Pick<ScoreVisit, 'distinctId' | 'referrer'> {
  return { distinctId: posthogCookieId(request) ?? viewer.posthogId ?? viewer.browserId, referrer: referrerPath(request) }
}

function posthogCookieId(request: NextRequest): string | undefined {
  try {
    const cookie = request.cookies.get(`ph_${getPosthogKey()}_posthog`)?.value
    const id = cookie ? (JSON.parse(cookie) as { distinct_id?: unknown }).distinct_id : undefined
    return typeof id === 'string' && /^[A-Za-z0-9_.:-]{1,200}$/.test(id) ? id : undefined
  } catch {
    return undefined
  }
}

/** The path for one of our own pages, origin and path for another site; never a query string. */
function referrerPath(request: NextRequest): string | null {
  const referrer = request.headers.get('referer')
  if (!referrer) return null
  try {
    const url = new URL(referrer)
    return (url.host === request.nextUrl.host ? url.pathname : `${url.origin}${url.pathname}`).slice(0, 1000)
  } catch {
    return null
  }
}
