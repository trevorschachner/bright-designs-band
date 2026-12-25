import { eq } from 'drizzle-orm'
import { db } from '@/lib/database'
import { showRequests } from '@/lib/database/schema'
import { gradeLabel } from '@/lib/display'
import { getAdminRecipients, TEAM_REPLY_ADDRESS } from '@/lib/email/recipients'
import { sendEmail } from '@/lib/email/service'
import { generateShowRequestDirectorTemplate, generateShowRequestTeamTemplate } from '@/lib/email/templates'
import { getPublicSiteUrl } from '@/lib/env'
import { buildDealType } from '@/lib/integrations/attio'
import { trackServerEvent } from '@/lib/observability/events'
import { reportError } from '@/lib/observability/report-error'
import { getRequestForAdmin } from '@/lib/services/show-requests'
import { syncRequestToAttio } from './attio-sync'
import { bandSizeLabel, describeLine, serviceLabels } from './describe'
import type { StoredRequest } from './requests'

type SendEmailPayload = Parameters<typeof sendEmail>[0]

async function trySend(payload: SendEmailPayload): Promise<string | null> {
  try {
    const result = await sendEmail(payload)
    return result.success ? null : (result.error ?? 'unknown error')
  } catch (error) {
    return error instanceof Error ? error.message : String(error)
  }
}

/**
 * Everything that follows a stored build, run after the response has gone
 * (Next `after()`, from ./actions.ts): the director's email, and for a build
 * that was sent, the team's email, the Attio sync and the analytics event.
 *
 * - **Sent:** the team gets the whole request with a link to its admin page;
 *   the director gets our titles and their private link.
 * - **Draft, first save only:** the director gets "here is your build" with
 *   the link. The team hears nothing: a draft is the director's until sent.
 *
 * The director's email never carries their own text (see the template); the
 * free text is on the page behind the link.
 *
 * Never throws: the build is already stored, so a mail or CRM outage is
 * recorded on the row (email_error, attio_sync_error) and reported.
 */
export async function notifyShowRequest(stored: StoredRequest): Promise<void> {
  try {
    const request = await getRequestForAdmin(stored.requestId)
    if (!request) return
    const siteUrl = getPublicSiteUrl().replace(/\/+$/, '')
    const link = `${siteUrl}/my-show/${stored.token}`
    const catalogTitles = request.lines.filter((line) => line.kind === 'arrangement').map((line) => line.title)
    const newCustomCount = request.lines.length - catalogTitles.length
    const changes = request.lines.reduce((sum, line) => sum + line.changes.length, 0)
    const firstName = request.directorName.trim().split(/\s+/)[0]

    if (stored.status === 'draft') {
      // A re-save changes nothing the director needs to hear about again.
      if (!stored.created) return
      const error = await trySend({
        to: request.directorEmail,
        subject: 'Your show build is saved',
        replyTo: TEAM_REPLY_ADDRESS,
        ...generateShowRequestDirectorTemplate({ kind: 'draft', firstName, catalogTitles, newCustomCount, link }),
      })
      if (error) {
        await reportError(new Error(`Draft email failed: ${error}`), { operation: 'notifyShowRequest.draft', requestId: request.id })
        await recordEmailError(request.id, `draft: ${error}`)
      }
      await trackServerEvent('show_request.draft_saved', { requestId: request.id, lines: request.lines.length })
      return
    }

    // Started now so it runs alongside the emails.
    const attio = syncRequestToAttio(request)

    const teamError = await trySend({
      to: getAdminRecipients(),
      subject: `New show build from ${request.directorName || 'a director'}${request.school ? ` (${request.school})` : ''}`,
      replyTo: request.directorEmail,
      ...generateShowRequestTeamTemplate({
        directorName: request.directorName,
        directorEmail: request.directorEmail,
        directorRole: request.directorRole,
        school: request.school,
        season: request.season,
        bandSize: bandSizeLabel(request.bandSize),
        level: gradeLabel(request.level),
        services: serviceLabels(request.services),
        targetRuntime: request.targetRuntime,
        deadline: request.deadline,
        notes: request.notes,
        lines: request.lines.map(describeLine),
        dealType: buildDealType(request.lines),
        adminUrl: `${siteUrl}/admin/requests/${request.id}`,
        pageUrl: request.attribution?.pageUrl,
      }),
    })
    if (teamError) {
      await reportError(new Error(`Team notification failed: ${teamError}`), { operation: 'notifyShowRequest.team', requestId: request.id })
    }

    const directorError = await trySend({
      to: request.directorEmail,
      subject: 'We have your show build',
      replyTo: TEAM_REPLY_ADDRESS,
      ...generateShowRequestDirectorTemplate({ kind: 'submitted', firstName, catalogTitles, newCustomCount, link }),
    })
    if (directorError) {
      await reportError(new Error(`Director confirmation failed: ${directorError}`), { operation: 'notifyShowRequest.director', requestId: request.id })
    }

    const errors = [teamError && `team: ${teamError}`, directorError && `director: ${directorError}`].filter(Boolean)
    await recordEmailError(request.id, errors.length ? errors.join('; ') : null)

    await attio
    await trackServerEvent('show_request.submitted', {
      requestId: request.id,
      lines: request.lines.length,
      newCustom: newCustomCount,
      changes,
      fromDraft: !stored.created,
    })
  } catch (error) {
    await reportError(error, { operation: 'notifyShowRequest', requestId: stored.requestId })
  }
}

async function recordEmailError(requestId: string, emailError: string | null): Promise<void> {
  try {
    await db
      .update(showRequests)
      .set({ emailError: emailError ? emailError.slice(0, 1000) : null })
      .where(eq(showRequests.id, requestId))
  } catch (error) {
    await reportError(error, { operation: 'notifyShowRequest.recordEmailError', requestId })
  }
}
