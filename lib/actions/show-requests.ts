'use server'

import { and, eq } from 'drizzle-orm'
import { syncRequestToAttio } from '@/lib/build/attio-sync'
import { showRequestItems, showRequests } from '@/lib/database/schema'
import { toIso } from '@/lib/services/cache'
import { getRequestForAdmin } from '@/lib/services/show-requests'
import {
  retryAttioSchema,
  updateRequestItemSchema,
  updateRequestStatusSchema,
  type LineStatus,
  type RequestStatus,
  type UpdateRequestItemInput,
  type UpdateRequestStatusInput,
} from '@/lib/validation/show-requests'
import { assertFresh, guarded, NotFoundError } from './_guarded'
import type { ActionResult } from './result'

/**
 * The team's writes to a show request (/admin/requests). The director's own
 * writes (send a build, save a draft) are public and live in
 * lib/build/actions.ts: everything in this folder is staff-only.
 *
 * guard('canManageRequests') → strict schema → write. Every save carries the
 * request's `updatedAt` as the page loaded it; a save against an older one is
 * `stale`, and each save returns the new stamp. One stamp covers the request
 * and its lines, so two people editing different lines of the same request
 * still see each other's change before overwriting anything.
 *
 * Nothing is cached for these rows (the director's page and the admin pages
 * are dynamic), so there is no invalidation.
 */

export type RequestStatusResult = { status: RequestStatus; updatedAt: string }

const runUpdateRequestStatus = guarded(
  'canManageRequests',
  updateRequestStatusSchema,
  async ({ id, status, updatedAt }, { db }) => {
    const row = await db.transaction(async (tx) => {
      const [current] = await tx
        .select({ updatedAt: showRequests.updatedAt })
        .from(showRequests)
        .where(eq(showRequests.id, id))
        .for('update')
      if (!current) throw new NotFoundError('request')
      assertFresh(current.updatedAt, updatedAt, 'request')
      const [updated] = await tx
        .update(showRequests)
        .set({ status, updatedAt: new Date() })
        .where(eq(showRequests.id, id))
        .returning({ status: showRequests.status, updatedAt: showRequests.updatedAt })
      return updated
    })
    return {
      data: { status: row.status, updatedAt: toIso(row.updatedAt) ?? '' },
      track: { event: 'show_request.updated' as const, props: { requestId: id, field: 'status' as const } },
    }
  },
  'updateRequestStatus'
)

/** Moves a request along (or archives it, which turns the director's link off). */
export async function updateRequestStatus(input: UpdateRequestStatusInput): Promise<ActionResult<RequestStatusResult>> {
  return runUpdateRequestStatus(input)
}

export type RequestItemResult = {
  itemId: number
  lineStatus: LineStatus
  clientNote: string | null
  internalNote: string | null
  updatedAt: string
}

const runUpdateRequestItem = guarded(
  'canManageRequests',
  updateRequestItemSchema,
  async ({ requestId, itemId, lineStatus, clientNote, internalNote, updatedAt }, { db }) => {
    const result = await db.transaction(async (tx) => {
      const [current] = await tx
        .select({ updatedAt: showRequests.updatedAt })
        .from(showRequests)
        .where(eq(showRequests.id, requestId))
        .for('update')
      if (!current) throw new NotFoundError('request')
      assertFresh(current.updatedAt, updatedAt, 'request')
      const [item] = await tx
        .update(showRequestItems)
        .set({ lineStatus, clientNote: clientNote || null, internalNote: internalNote || null })
        .where(and(eq(showRequestItems.id, itemId), eq(showRequestItems.requestId, requestId)))
        .returning({
          itemId: showRequestItems.id,
          lineStatus: showRequestItems.lineStatus,
          clientNote: showRequestItems.clientNote,
          internalNote: showRequestItems.internalNote,
        })
      if (!item) throw new NotFoundError('line')
      const [stamped] = await tx
        .update(showRequests)
        .set({ updatedAt: new Date() })
        .where(eq(showRequests.id, requestId))
        .returning({ updatedAt: showRequests.updatedAt })
      return { ...item, updatedAt: toIso(stamped.updatedAt) ?? '' }
    })
    return {
      data: result,
      track: { event: 'show_request.updated' as const, props: { requestId, field: 'line' as const } },
    }
  },
  'updateRequestItem'
)

/** One line's status and notes. `clientNote` is shown to the director; `internalNote` never is. */
export async function updateRequestItem(input: UpdateRequestItemInput): Promise<ActionResult<RequestItemResult>> {
  return runUpdateRequestItem(input)
}

export type AttioRetryResult = {
  synced: boolean
  attioRecordUrl: string | null
  attioSyncError: string | null
  attioSyncedAt: string | null
}

const runRetryAttioSync = guarded(
  'canManageRequests',
  retryAttioSchema,
  async ({ id }) => {
    const request = await getRequestForAdmin(id)
    if (!request) throw new NotFoundError('request')
    // A draft is not a lead yet: it reaches Attio when the director sends it.
    if (request.status !== 'draft') await syncRequestToAttio(request)
    const after = await getRequestForAdmin(id)
    if (!after) throw new NotFoundError('request')
    return {
      data: {
        synced: Boolean(after.attioSyncedAt) && !after.attioSyncError,
        attioRecordUrl: after.attioRecordUrl,
        attioSyncError: after.attioSyncError,
        attioSyncedAt: after.attioSyncedAt,
      },
    }
  },
  'retryAttioSync'
)

/**
 * Sends the request to Attio again. Safe to repeat: the stored deal id means
 * a retry updates the deal it already made rather than making a second one
 * (lib/integrations/attio.ts).
 */
export async function retryAttioSync(input: { id: string }): Promise<ActionResult<AttioRetryResult>> {
  return runRetryAttioSync(input)
}
