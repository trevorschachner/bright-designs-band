import { after, type NextRequest } from 'next/server'
import { consume } from '@/lib/rate-limit'
import { getPerusalScore, getScorePart, type ScorePart } from '@/lib/services/perusal-scores'
import { checkScoreView, claimScoreView } from './daily-cap'
import { followUpCapHit } from './follow-up'
import { readScorePass, SCORE_PASS_COOKIE, type ScoreViewer } from './pass'

/** Per pass, both routes together: far above real use, low enough to stop a script re-opening scores. */
const RATE_LIMIT = { limit: 120, windowMinutes: 10 }

/**
 * Whether this visitor may open a part's perusal score now (#102). The one
 * decision behind both routes: the score itself (`/scores/<slug>`) and the
 * question the "View perusal score" button asks first
 * (`/api/scores/<slug>/access`).
 *
 * `claim` records the view against the daily cap; `check` does not. Either way
 * the day's first refusal emails the team and tags the lead, after the
 * response. Throws when the database is unavailable: serve nothing then.
 */
export type ScoreAccess =
  | { access: 'no_score' }
  | { access: 'no_pass' }
  | { access: 'cap_reached' }
  | { access: 'rate_limited'; retryAfterSeconds: number }
  | { access: 'granted'; viewer: ScoreViewer; part: ScorePart; path: string; isNew: boolean }

export async function scoreAccess(request: NextRequest, slug: string, mode: 'claim' | 'check', now: Date): Promise<ScoreAccess> {
  const part = await getScorePart(slug)
  const path = part && (await getPerusalScore(part.id))
  if (!part || !path) return { access: 'no_score' }

  const viewer = readScorePass(request.cookies.get(SCORE_PASS_COOKIE)?.value, now)
  if (!viewer) return { access: 'no_pass' }

  const limit = await consume(`score-view:${viewer.browserId}`, RATE_LIMIT, now)
  if (!limit.allowed) return { access: 'rate_limited', retryAfterSeconds: limit.retryAfterSeconds }

  const decision = await (mode === 'claim' ? claimScoreView : checkScoreView)(viewer, part.id, now)
  if (!decision.allowed) {
    const { emailAttempt } = decision
    if (emailAttempt) after(() => followUpCapHit(viewer, emailAttempt, now))
    return { access: 'cap_reached' }
  }
  return { access: 'granted', viewer, part, path, isNew: decision.isNew }
}
