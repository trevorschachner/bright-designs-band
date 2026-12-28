import { asc, count, desc, eq, sql } from 'drizzle-orm'
import { db } from '@/lib/database'
import { showRequestItems, showRequests } from '@/lib/database/schema'
import { tokenHashOf } from '@/lib/build/token'
import type {
  BandSize,
  ChangeRequest,
  LineStatus,
  NewCustomBrief,
  RequestAttribution,
  RequestStatus,
} from '@/lib/validation/show-requests'
import { REQUEST_STATUSES } from '@/lib/validation/show-requests'
import { getBuildArrangementsByIds } from './build-catalog'
import { toIso } from './cache'

/**
 * Reads of stored builds (show_requests, show_request_items). Never cached:
 * the director's page and the admin both show a status the team just changed,
 * and a private page must not sit in a shared cache.
 *
 * Two views of one request. The director's (`getRequestByToken`) has no
 * internal notes and no CRM fields; the team's (`getRequestForAdmin`) has
 * everything.
 */

export type RequestLine = {
  id: number
  position: number
  kind: 'arrangement' | 'new_custom'
  /** As it was when the build was stored. */
  title: string
  showTitle: string | null
  durationSeconds: number | null
  scene: string | null
  fromShowId: number | null
  changes: ChangeRequest[]
  brief: NewCustomBrief | null
  lineStatus: LineStatus
  clientNote: string | null
  /** The catalog part as it is today; null for a new custom piece or a part since deleted. */
  arrangementId: number | null
  slug: string | null
  audioUrl: string | null
}

export type AdminRequestLine = RequestLine & { internalNote: string | null }

type RequestFields = {
  id: string
  status: RequestStatus
  directorName: string
  directorEmail: string
  directorRole: string | null
  school: string | null
  season: string | null
  bandSize: BandSize | null
  level: string | null
  services: string[]
  targetRuntime: string | null
  deadline: string | null
  notes: string | null
  submittedAt: string | null
  createdAt: string
  /** ISO; the admin sends it back with every save (optimistic concurrency). */
  updatedAt: string
}

export type RequestDetail = RequestFields & { lines: RequestLine[] }

export type AdminRequestDetail = RequestFields & {
  lines: AdminRequestLine[]
  attribution: RequestAttribution | null
  attioPersonId: string | null
  attioDealId: string | null
  attioRecordUrl: string | null
  attioSyncError: string | null
  attioSyncedAt: string | null
  emailError: string | null
}

type RequestRow = typeof showRequests.$inferSelect
type ItemRow = typeof showRequestItems.$inferSelect

function toFields(row: RequestRow): RequestFields {
  return {
    id: row.id,
    status: row.status,
    directorName: row.directorName,
    directorEmail: row.directorEmail,
    directorRole: row.directorRole,
    school: row.school,
    season: row.season,
    bandSize: row.bandSize,
    level: row.level,
    services: row.services ?? [],
    targetRuntime: row.targetRuntime,
    deadline: row.deadline,
    notes: row.notes,
    submittedAt: toIso(row.submittedAt),
    createdAt: toIso(row.createdAt) ?? '',
    updatedAt: toIso(row.updatedAt) ?? '',
  }
}

async function loadLines(requestId: string): Promise<AdminRequestLine[]> {
  const items: ItemRow[] = await db
    .select()
    .from(showRequestItems)
    .where(eq(showRequestItems.requestId, requestId))
    .orderBy(asc(showRequestItems.position), asc(showRequestItems.id))
  const live = await getBuildArrangementsByIds(items.flatMap((item) => (item.arrangementId ? [item.arrangementId] : [])))
  const liveById = new Map(live.map((a) => [a.id, a]))
  return items.map((item) => {
    const now = item.arrangementId ? liveById.get(item.arrangementId) : undefined
    return {
      id: item.id,
      position: item.position,
      kind: item.kind,
      title: item.titleSnapshot,
      showTitle: item.showTitleSnapshot,
      durationSeconds: item.durationSecondsSnapshot,
      scene: item.sceneSnapshot,
      fromShowId: item.fromShowId,
      changes: item.changes ?? [],
      brief: item.brief,
      lineStatus: item.lineStatus,
      clientNote: item.clientNote,
      internalNote: item.internalNote,
      arrangementId: now ? now.id : null,
      slug: now?.slug ?? null,
      audioUrl: now?.audioUrl ?? null,
    }
  })
}

/**
 * The request behind a `/my-show/<token>` link, as the director may see it.
 * Null for a malformed or unknown token and for an archived request
 * (archiving is how the team turns a link off).
 */
export async function getRequestByToken(token: string): Promise<RequestDetail | null> {
  const hash = tokenHashOf(token)
  if (!hash) return null
  const [row] = await db.select().from(showRequests).where(eq(showRequests.tokenHash, hash)).limit(1)
  if (!row || row.status === 'archived') return null
  const lines = await loadLines(row.id)
  return { ...toFields(row), lines: lines.map(({ internalNote: _internal, ...line }) => line) }
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

/** Everything about one request, for the team. Null when there is no such request. */
export async function getRequestForAdmin(id: string): Promise<AdminRequestDetail | null> {
  if (!UUID.test(id)) return null
  const [row] = await db.select().from(showRequests).where(eq(showRequests.id, id)).limit(1)
  if (!row) return null
  return {
    ...toFields(row),
    lines: await loadLines(row.id),
    attribution: row.attribution ?? null,
    attioPersonId: row.attioPersonId,
    attioDealId: row.attioDealId,
    attioRecordUrl: row.attioRecordUrl,
    attioSyncError: row.attioSyncError,
    attioSyncedAt: toIso(row.attioSyncedAt),
    emailError: row.emailError,
  }
}

export type RequestListRow = {
  id: string
  status: RequestStatus
  directorName: string
  directorEmail: string
  school: string | null
  season: string | null
  createdAt: string
  submittedAt: string | null
  lineCount: number
  newCustomCount: number
  changeCount: number
  attioRecordUrl: string | null
  attioSyncError: string | null
  attioSyncedAt: string | null
}

export const isRequestStatus = (value: unknown): value is RequestStatus =>
  typeof value === 'string' && (REQUEST_STATUSES as readonly string[]).includes(value)

/**
 * One page of requests for /admin/requests, newest first. With no `status`
 * it lists everything the team works on: sent requests, not drafts (a draft
 * is the director's until they send it) and not archived ones.
 */
export async function getRequestsPage({
  page,
  limit,
  status,
}: {
  page: number
  limit: number
  status?: RequestStatus
}): Promise<{ data: RequestListRow[]; total: number; counts: Record<string, number> }> {
  const where = status ? eq(showRequests.status, status) : sql`${showRequests.status} not in ('draft', 'archived')`
  // The outer id is written out: drizzle renders a bare "id" here, which the
  // subquery would read as the item's own id.
  const lineCount = sql<number>`(select count(*)::int from show_request_items i where i.request_id = show_requests.id)`
  const newCustomCount = sql<number>`(select count(*)::int from show_request_items i where i.request_id = show_requests.id and i.kind = 'new_custom')`
  const changeCount = sql<number>`(select coalesce(sum(jsonb_array_length(i.changes)), 0)::int from show_request_items i where i.request_id = show_requests.id)`

  const [rows, totals, byStatus] = await Promise.all([
    db
      .select({
        id: showRequests.id,
        status: showRequests.status,
        directorName: showRequests.directorName,
        directorEmail: showRequests.directorEmail,
        school: showRequests.school,
        season: showRequests.season,
        createdAt: showRequests.createdAt,
        submittedAt: showRequests.submittedAt,
        lineCount,
        newCustomCount,
        changeCount,
        attioRecordUrl: showRequests.attioRecordUrl,
        attioSyncError: showRequests.attioSyncError,
        attioSyncedAt: showRequests.attioSyncedAt,
      })
      .from(showRequests)
      .where(where)
      .orderBy(desc(sql`coalesce(${showRequests.submittedAt}, ${showRequests.createdAt})`), desc(showRequests.id))
      .limit(limit)
      .offset((page - 1) * limit),
    db.select({ total: count() }).from(showRequests).where(where),
    db.select({ status: showRequests.status, total: count() }).from(showRequests).groupBy(showRequests.status),
  ])

  return {
    data: rows.map((row) => ({
      ...row,
      lineCount: Number(row.lineCount),
      newCustomCount: Number(row.newCustomCount),
      changeCount: Number(row.changeCount),
      createdAt: toIso(row.createdAt) ?? '',
      submittedAt: toIso(row.submittedAt),
      attioSyncedAt: toIso(row.attioSyncedAt),
    })),
    total: Number(totals[0]?.total ?? 0),
    counts: Object.fromEntries(byStatus.map((row) => [row.status, Number(row.total)])),
  }
}
