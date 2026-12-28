import { eq } from 'drizzle-orm'
import { db } from '@/lib/database'
import { showRequestItems, showRequests } from '@/lib/database/schema'
import type { ActionIssue } from '@/lib/actions/result'
import { reportError } from '@/lib/observability/report-error'
import { consume } from '@/lib/rate-limit'
import { getBuildArrangementsByIds, getShowMemberships } from '@/lib/services/build-catalog'
import { verifyTurnstile } from '@/lib/turnstile'
import { traceUrl } from '@/lib/validation/contact'
import {
  draftRequestSchema,
  submitRequestSchema,
  type RequestAttribution,
  type ShowRequestInput,
} from '@/lib/validation/show-requests'
import { createToken, hashToken } from './token'

/**
 * Stores a build sent from /build (#84): the public write behind
 * `submitShowRequest` and `saveDraft` (./actions.ts).
 *
 * Anyone can call it, so the order is the contact form's: validate, then the
 * per-IP rate limit (before Turnstile, so a flood of bad tokens cannot make us
 * call Cloudflare without bound), then Turnstile, and only then the database.
 *
 * Nothing the browser says about an arrangement is kept except its id: the
 * title, show, role and length are read from the catalog here and stored as
 * the line's snapshot, so a request stays readable after the catalog changes
 * and a director cannot rename our music.
 *
 * Emails, the Attio sync and analytics are not done here: the caller runs
 * ./notify.ts after the response (Next `after()`), from the returned ids.
 */

const RATE_LIMIT = { limit: 5, windowMinutes: 10 }

export type RequestMode = 'submit' | 'draft'

export type RequestError = 'invalid' | 'rate_limited' | 'verification' | 'already_sent' | 'failed'

export type StoredRequest = {
  /** The secret for /my-show/<token>. Returned once; only its hash is stored. */
  token: string
  requestId: string
  status: 'submitted' | 'draft'
  /** False when an existing draft was saved again or sent. */
  created: boolean
}

export type RequestResult =
  | { ok: true; data: StoredRequest }
  | { ok: false; error: RequestError; issues?: ActionIssue[]; retryAfterSeconds?: number }

/** Thrown inside the transaction when the draft being replaced was already sent. */
class AlreadySentError extends Error {}

function cleanAttribution(attribution: RequestAttribution): RequestAttribution | null {
  if (!attribution) return null
  const touch = attribution.firstTouch
  const cleaned = {
    pageUrl: traceUrl(attribution.pageUrl),
    referrerUrl: traceUrl(attribution.referrerUrl),
    firstTouch: touch
      ? {
          referrer: traceUrl(touch.referrer),
          landingUrl: traceUrl(touch.landingUrl),
          utmSource: touch.utmSource?.trim() || undefined,
          utmMedium: touch.utmMedium?.trim() || undefined,
          utmCampaign: touch.utmCampaign?.trim() || undefined,
        }
      : undefined,
    posthogId: attribution.posthogId,
  }
  return JSON.parse(JSON.stringify(cleaned)) as RequestAttribution
}

export async function storeShowRequest(mode: RequestMode, input: unknown, ctx: { ip: string }): Promise<RequestResult> {
  const parsed = (mode === 'submit' ? submitRequestSchema : draftRequestSchema).safeParse(input)
  if (!parsed.success) {
    return {
      ok: false,
      error: 'invalid',
      issues: parsed.error.issues.map((issue) => ({ path: issue.path.join('.'), message: issue.message })),
    }
  }
  const data: ShowRequestInput = parsed.data as ShowRequestInput

  // Its own bucket: a director who used the contact form a minute ago can still send a build.
  const limit = await consume(`build:${ctx.ip}`, RATE_LIMIT)
  if (!limit.allowed) return { ok: false, error: 'rate_limited', retryAfterSeconds: limit.retryAfterSeconds }

  if (!(await verifyTurnstile(data.turnstileToken, ctx.ip))) return { ok: false, error: 'verification' }

  try {
    // Re-read every arrangement: only ids are trusted from the browser.
    const arrangementLines = data.lines.flatMap((line, index) => (line.kind === 'arrangement' ? [{ line, index }] : []))
    const catalog = await getBuildArrangementsByIds(arrangementLines.map(({ line }) => line.arrangementId))
    const byId = new Map(catalog.map((a) => [a.id, a]))
    const missing = arrangementLines.filter(({ line }) => !byId.has(line.arrangementId))
    if (missing.length > 0) {
      return {
        ok: false,
        error: 'invalid',
        issues: missing.map(({ index }) => ({ path: `lines.${index}`, message: 'This arrangement is no longer in the catalog' })),
      }
    }
    // "Use this whole show" is kept only when the part really is on that show.
    const memberships = await getShowMemberships(
      arrangementLines.flatMap(({ line }) => (line.fromShowId ? [{ showId: line.fromShowId, arrangementId: line.arrangementId }] : []))
    )

    const now = new Date()
    const { plan } = data
    const hasBandSize = Object.values(plan.bandSize).some((value) => value !== null)
    const requestValues = {
      status: mode === 'submit' ? ('submitted' as const) : ('draft' as const),
      directorName: plan.name,
      directorEmail: plan.email,
      directorRole: plan.directorRole || null,
      school: plan.school || null,
      season: plan.season,
      bandSize: hasBandSize ? plan.bandSize : null,
      level: plan.level,
      services: plan.services,
      targetRuntime: plan.targetRuntime || null,
      deadline: plan.deadline || null,
      notes: plan.notes || null,
      attribution: cleanAttribution(data.attribution),
      submittedAt: mode === 'submit' ? now : null,
      updatedAt: now,
    }

    const itemValues = data.lines.map((line, index) => {
      if (line.kind === 'new_custom') {
        const { kind: _kind, ...brief } = line
        return {
          position: index + 1,
          kind: 'new_custom' as const,
          arrangementId: null,
          fromShowId: null,
          titleSnapshot: brief.songTitle,
          showTitleSnapshot: null,
          durationSecondsSnapshot: null,
          sceneSnapshot: brief.role,
          changes: [],
          brief,
        }
      }
      const part = byId.get(line.arrangementId)!
      const fromShowTitle = line.fromShowId ? memberships.get(`${line.fromShowId}:${line.arrangementId}`) : undefined
      return {
        position: index + 1,
        kind: 'arrangement' as const,
        arrangementId: part.id,
        fromShowId: fromShowTitle !== undefined ? line.fromShowId : null,
        titleSnapshot: part.title,
        showTitleSnapshot: fromShowTitle ?? part.showTitle,
        durationSecondsSnapshot: part.durationSeconds,
        sceneSnapshot: part.scene,
        // A change with no note says nothing the team can act on beyond its kind; keep it anyway.
        changes: line.changes,
        brief: null,
      }
    })

    const stored = await db.transaction(async (tx) => {
      let requestId: string | null = null
      let token: string | null = null

      if (data.draftToken) {
        const [existing] = await tx
          .select({ id: showRequests.id, status: showRequests.status })
          .from(showRequests)
          .where(eq(showRequests.tokenHash, hashToken(data.draftToken)))
          .for('update')
        if (existing && existing.status !== 'draft') throw new AlreadySentError()
        if (existing) {
          // Same row, same link: the director keeps the address they were emailed.
          await tx.update(showRequests).set(requestValues).where(eq(showRequests.id, existing.id))
          await tx.delete(showRequestItems).where(eq(showRequestItems.requestId, existing.id))
          requestId = existing.id
          token = data.draftToken
        }
      }

      const created = requestId === null
      if (requestId === null) {
        const fresh = createToken()
        const [row] = await tx
          .insert(showRequests)
          .values({ ...requestValues, tokenHash: fresh.hash })
          .returning({ id: showRequests.id })
        requestId = row.id
        token = fresh.token
      }

      const id: string = requestId
      await tx.insert(showRequestItems).values(itemValues.map((item) => ({ ...item, requestId: id })))
      return { requestId: id, token: token!, created }
    })

    return { ok: true, data: { ...stored, status: mode === 'submit' ? 'submitted' : 'draft' } }
  } catch (error) {
    if (error instanceof AlreadySentError) return { ok: false, error: 'already_sent' }
    await reportError(error, { operation: 'storeShowRequest', mode, degradedTo: "RequestResult 'failed'" })
    return { ok: false, error: 'failed' }
  }
}
