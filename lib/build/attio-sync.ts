import { eq } from 'drizzle-orm'
import { db } from '@/lib/database'
import { showRequests } from '@/lib/database/schema'
import { gradeLabel } from '@/lib/display'
import { getPublicSiteUrl } from '@/lib/env'
import { getEnv } from '@/lib/env.server'
import { syncShowRequestToAttio, type AttioRequestResult } from '@/lib/integrations/attio'
import { reportError } from '@/lib/observability/report-error'
import type { AdminRequestDetail } from '@/lib/services/show-requests'
import { bandSizeLabel, describeLine } from './describe'

const DEFAULT_DEAL_OWNER = 'trevor@brightdesigns.band'

/**
 * Syncs one stored build to Attio and records the outcome on its row: the
 * person and deal ids (which make the next attempt idempotent), the record
 * link, and the error if there was one. Used right after a build is sent
 * (./notify.ts) and by "Retry Attio sync" in admin.
 *
 * Never throws. It does not touch `updated_at`: the sync is not an edit, and
 * bumping it would make an open admin page's next save `stale`.
 */
export async function syncRequestToAttio(request: AdminRequestDetail): Promise<AttioRequestResult> {
  let result: AttioRequestResult
  try {
    const env = getEnv()
    const [firstName = '', ...rest] = request.directorName.trim().split(/\s+/)
    result = await syncShowRequestToAttio(
      {
        requestId: request.id,
        email: request.directorEmail,
        firstName,
        lastName: rest.join(' '),
        school: request.school,
        role: request.directorRole,
        season: request.season,
        services: request.services,
        lines: request.lines.map((line) => {
          const d = describeLine(line)
          return {
            kind: d.kind,
            title: d.title,
            detail: d.detail,
            role: d.role,
            length: d.length,
            link: d.link,
            notes: d.notes,
            changes: d.changes.map((change) => (change.note ? `${change.label}: ${change.note}` : change.label)),
          }
        }),
        bandSize: bandSizeLabel(request.bandSize),
        level: gradeLabel(request.level),
        targetRuntime: request.targetRuntime,
        deadline: request.deadline,
        notes: request.notes,
        pageUrl: request.attribution?.pageUrl,
        referrerUrl: request.attribution?.referrerUrl,
        firstTouch: request.attribution?.firstTouch,
        posthogId: request.attribution?.posthogId,
        siteUrl: getPublicSiteUrl(),
      },
      { apiKey: env.ATTIO_API_KEY, ownerEmail: env.ATTIO_DEAL_OWNER_EMAIL ?? DEFAULT_DEAL_OWNER },
      { dealId: request.attioDealId }
    )
  } catch (error) {
    result = { status: 'failed', error: error instanceof Error ? error.message : String(error) }
  }

  if (result.status === 'skipped') return result
  if (result.status === 'failed') {
    await reportError(new Error(result.error), { operation: 'syncShowRequestToAttio', requestId: request.id })
  }
  try {
    await db
      .update(showRequests)
      .set(
        result.status === 'synced'
          ? {
              attioPersonId: result.personId,
              attioDealId: result.dealId,
              attioRecordUrl: result.recordUrl ?? request.attioRecordUrl,
              attioSyncError: null,
              attioSyncedAt: new Date(),
            }
          : {
              attioPersonId: result.personId ?? request.attioPersonId,
              attioDealId: result.dealId ?? request.attioDealId,
              attioRecordUrl: result.recordUrl ?? request.attioRecordUrl,
              attioSyncError: result.error.slice(0, 1000),
              attioSyncedAt: new Date(),
            }
      )
      .where(eq(showRequests.id, request.id))
  } catch (error) {
    await reportError(error, { operation: 'syncRequestToAttio.record', requestId: request.id })
  }
  return result
}
