import { randomUUID } from 'crypto'
import { after, NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { db } from '@/lib/database'
import { contactSubmissions } from '@/lib/database/schema'
import { getPublicSiteUrl } from '@/lib/env'
import { syncStoredSubmissionToAttio } from '@/lib/integrations/attio-submission'
import { trackServerEvent } from '@/lib/observability/events'
import { reportError } from '@/lib/observability/report-error'
import { consume, getClientIp } from '@/lib/rate-limit'
import { issueScorePass, readScorePass, SCORE_PASS_COOKIE, scorePassCookie } from '@/lib/scores/pass'
import { verifyTurnstile } from '@/lib/turnstile'
import { PRIVATE_HEADERS } from '@/lib/utils/api-helpers'
import { SCORE_ROLE_LABELS, scoreRequestSchema } from '@/lib/validation/score-request'

const RATE_LIMIT = { limit: 5, windowMinutes: 10 }
const SOURCE = 'score_request'

const refuse = (status: number, body: { error: string; details?: unknown }, headers = {}) =>
  NextResponse.json(body, { status, headers: { ...PRIVATE_HEADERS, ...headers } })

/**
 * POST /api/scores/request: the perusal score form (#102). Stores the lead,
 * sets the 30-day score pass cookie, and syncs the lead to Attio after the
 * response. Nobody is emailed.
 *
 * Body: `scoreRequestSchema` (name, email, school, role, termsAgreed: true,
 * turnstileToken, plus the page trail the contact form sends).
 *
 *   200 { success: true }            the pass is set; open /scores/<slug>
 *   400 { error, details? }          details.fieldErrors by field; none when
 *                                    Turnstile failed ("Verification failed")
 *   429 { error }                    with Retry-After
 *   500 { error }                    nothing was set
 */
export async function POST(request: NextRequest) {
  let body: unknown
  try {
    body = await request.json()
  } catch {
    return refuse(400, { error: 'Bad request' })
  }
  const parsed = scoreRequestSchema.safeParse(body)
  if (!parsed.success) return refuse(400, { error: 'Bad request', details: z.flattenError(parsed.error) })
  const { turnstileToken, termsAgreed, ...lead } = parsed.data

  // Same order as the contact form: the rate limit bounds the calls to
  // Cloudflare. Its own bucket, so using one form does not use up the other.
  const ip = getClientIp(request.headers)
  const limit = await consume(`score:${ip}`, RATE_LIMIT)
  if (!limit.allowed) {
    return refuse(429, { error: 'Too many submissions. Please try again later.' }, { 'Retry-After': String(limit.retryAfterSeconds) })
  }
  if (!(await verifyTurnstile(turnstileToken, ip))) return refuse(400, { error: 'Verification failed' })

  try {
    // Issued before anything is stored: without a signing secret this throws.
    const { name, email, school, role, posthogId } = lead
    const browserId = readScorePass(request.cookies.get(SCORE_PASS_COOKIE)?.value)?.browserId ?? randomUUID()
    const pass = issueScorePass({ name, email, school, role, browserId, posthogId })

    const [firstName, ...rest] = name.split(/\s+/)
    const lastName = rest.join(' ')
    const roleLabel = SCORE_ROLE_LABELS[role]
    const [row] = await db
      .insert(contactSubmissions)
      .values({
        firstName,
        lastName,
        email,
        school,
        service: 'Perusal score request',
        message: `Role: ${roleLabel}`,
        source: SOURCE,
        privacyAgreed: termsAgreed,
        ipAddress: ip,
        userAgent: request.headers.get('user-agent') || 'unknown',
        pageUrl: lead.pageUrl ?? null,
        referrerUrl: lead.referrerUrl ?? null,
      })
      .returning({ id: contactSubmissions.id })

    after(async () => {
      await Promise.all([
        trackServerEvent('contact.received', { type: SOURCE, source: SOURCE }),
        syncStoredSubmissionToAttio(row.id, {
          kind: 'score_request',
          email,
          firstName,
          lastName,
          school,
          role: roleLabel,
          pageUrl: lead.pageUrl,
          referrerUrl: lead.referrerUrl,
          firstTouch: lead.firstTouch,
          posthogId,
          submissionId: row.id,
          siteUrl: getPublicSiteUrl(),
        }),
      ])
    })

    const response = NextResponse.json({ success: true }, { headers: PRIVATE_HEADERS })
    response.cookies.set(scorePassCookie(pass))
    return response
  } catch (error) {
    await reportError(error, { operation: 'POST /api/scores/request' })
    return refuse(500, { error: 'Something went wrong. Please try again later.' })
  }
}
