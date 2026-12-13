'use server'

import { and, asc, eq, inArray, isNotNull, ne } from 'drizzle-orm'
import type { Database, Tx } from '@/lib/database'
import { arrangements, files, showArrangements, shows, slugRedirects } from '@/lib/database/schema'
import { removeOwnersFiles, type FileOwner } from '@/lib/services/file-removal'
import { invalidateArrangement, invalidateShow } from '@/lib/services/invalidate'
import { toIso } from '@/lib/services/cache'
import { firstFreeSlug, slugFromTitle } from '@/lib/slug'
import {
  createShowSchema,
  setFeaturedSchema,
  setShowTagsSchema,
  showIdSchema,
  updateShowActionSchema,
  type CreateShowInput,
  type UpdateShowActionInput,
} from '@/lib/validation/shows'
import { assertFresh, ConflictError, guarded, InvalidError, NotFoundError } from './_guarded'
import { replaceTagLinks } from './_links'
import type { ActionResult } from './result'

/**
 * Show writes for the admin. Each action: guard('canManageShows') → strict
 * schema → its writes (in one transaction where there is more than one) →
 * invalidateShow after commit. See ./README.md.
 *
 * Slugs: `updateShow` changes the slug only when `slug` is sent. On a change
 * the previous slug is recorded in `slug_redirects`, so /shows/<old> 308s to
 * the new URL, and any redirect row whose old slug is the new one is deleted
 * (a live slug never also redirects).
 */

export type ShowWriteResult = {
  id: number
  slug: string
  title: string
  featured: boolean
  /** Send this back as `updatedAt` on the next `updateShow`. */
  updatedAt: string
}

const WRITE_COLUMNS = {
  id: shows.id,
  slug: shows.slug,
  title: shows.title,
  featured: shows.featured,
  updatedAt: shows.updatedAt,
}

type WriteRow = { id: number; slug: string; title: string; featured: boolean; updatedAt: Date | string }

function toWriteResult(row: WriteRow): ShowWriteResult {
  return { id: row.id, slug: row.slug, title: row.title, featured: row.featured, updatedAt: toIso(row.updatedAt) ?? '' }
}

/** A slug a show now owns must not also redirect (to it or another show). */
async function releaseRedirect(tx: Tx, slug: string) {
  await tx.delete(slugRedirects).where(eq(slugRedirects.oldSlug, slug))
}

/** Locks the show row; throws NotFoundError when it does not exist. */
async function lockShow(tx: Tx, id: number) {
  const [row] = await tx
    .select({ id: shows.id, slug: shows.slug, updatedAt: shows.updatedAt })
    .from(shows)
    .where(eq(shows.id, id))
    .limit(1)
    .for('update')
  if (!row) throw new NotFoundError('show')
  return row
}

// ---------------------------------------------------------------------------

/** A slug another show holds, or used to hold (a live redirect). */
async function showSlugTaken(tx: Tx, slug: string): Promise<boolean> {
  const [taken] = await tx.select({ id: shows.id }).from(shows).where(eq(shows.slug, slug)).limit(1)
  if (taken) return true
  const [redirected] = await tx
    .select({ showId: slugRedirects.showId })
    .from(slugRedirects)
    .where(eq(slugRedirects.oldSlug, slug))
    .limit(1)
  return Boolean(redirected)
}

const runCreateShow = guarded(
  'canManageShows',
  createShowSchema,
  async (data, { db }) => {
    const { tags: tagIds, ...fields } = data
    const base = slugFromTitle(fields.title)
    if (!base) throw new InvalidError([{ path: 'title', message: 'Title needs at least one letter or number' }])

    const created = await db.transaction(async (tx) => {
      // Shows number from -1 (parts from -2): existing show URLs depend on it.
      const slug = await firstFreeSlug(base, (candidate) => showSlugTaken(tx, candidate), 1)
      const [row] = await tx
        .insert(shows)
        .values({
          title: fields.title,
          slug,
          year: fields.year ?? null,
          difficulty: fields.difficulty ?? null,
          duration: fields.duration ?? null,
          description: fields.description ?? null,
          price: fields.price ?? null,
          thumbnailUrl: fields.thumbnailUrl ?? null,
          programNotes: fields.programNotes ?? null,
          videoUrl: fields.videoUrl ?? null,
          displayOrder: fields.displayOrder ?? 0,
        })
        .returning(WRITE_COLUMNS)
      // Belt and braces: the probe skipped redirected slugs, but a redirect
      // written concurrently must not shadow the new show.
      await releaseRedirect(tx, row.slug)
      if (tagIds && tagIds.length > 0) await replaceTagLinks(tx, { showId: row.id }, tagIds)
      return row
    })

    return {
      data: toWriteResult(created),
      invalidate: () => invalidateShow(created.id, created.slug),
      track: { event: 'show.saved', props: { showId: created.id, slug: created.slug, created: true } },
    }
  },
  'createShow'
)

export async function createShow(input: CreateShowInput): Promise<ActionResult<ShowWriteResult>> {
  return runCreateShow(input)
}

// ---------------------------------------------------------------------------

const runUpdateShow = guarded(
  'canManageShows',
  updateShowActionSchema,
  async (data, { db }) => {
    const { id, updatedAt, tags: tagIds, ...fields } = data

    const { row, previousSlug } = await db.transaction(async (tx) => {
      const current = await lockShow(tx, id)
      assertFresh(current.updatedAt, updatedAt, 'show')

      const slugChanged = fields.slug !== undefined && fields.slug !== current.slug
      const [updated] = await tx
        .update(shows)
        .set({ ...fields, updatedAt: new Date() })
        .where(eq(shows.id, id))
        .returning(WRITE_COLUMNS)

      if (slugChanged) {
        await releaseRedirect(tx, updated.slug)
        await tx
          .insert(slugRedirects)
          .values({ oldSlug: current.slug, showId: id })
          .onConflictDoUpdate({ target: slugRedirects.oldSlug, set: { showId: id, createdAt: new Date() } })
      }

      if (tagIds !== undefined) await replaceTagLinks(tx, { showId: id }, tagIds)

      return { row: updated, previousSlug: current.slug }
    })

    return {
      data: toWriteResult(row),
      invalidate: () => invalidateShow(row.id, row.slug, previousSlug),
      track: { event: 'show.saved', props: { showId: row.id, slug: row.slug, created: false } },
    }
  },
  'updateShow'
)

/**
 * Saves the editor. `updatedAt` must be the value the editor loaded (or got
 * back from its last save); if the show changed since, nothing is written and
 * the result is `stale`.
 */
export async function updateShow(input: UpdateShowActionInput): Promise<ActionResult<ShowWriteResult>> {
  return runUpdateShow(input)
}

// ---------------------------------------------------------------------------

type ShowPart = { id: number; slug: string }

/**
 * The show's parts, split by whether deleting the show deletes them: `sole`
 * parts are on this show only; `shared` parts are also on another show and
 * outlive it (since #51 a part can be on several shows).
 */
async function showParts(q: Database | Tx, showId: number): Promise<{ sole: ShowPart[]; shared: ShowPart[] }> {
  const parts = await q
    .select({ id: showArrangements.arrangementId, slug: arrangements.slug })
    .from(showArrangements)
    .innerJoin(arrangements, eq(arrangements.id, showArrangements.arrangementId))
    .where(eq(showArrangements.showId, showId))
    .orderBy(asc(showArrangements.orderIndex))
  if (parts.length === 0) return { sole: [], shared: [] }
  const elsewhere = await q
    .select({ arrangementId: showArrangements.arrangementId })
    .from(showArrangements)
    .where(and(inArray(showArrangements.arrangementId, parts.map((p) => p.id)), ne(showArrangements.showId, showId)))
  const sharedIds = new Set(elsewhere.map((row) => row.arrangementId))
  const toPart = (p: { id: number; slug: string }) => ({ id: p.id, slug: p.slug })
  return {
    sole: parts.filter((p) => !sharedIds.has(p.id)).map(toPart),
    shared: parts.filter((p) => sharedIds.has(p.id)).map(toPart),
  }
}

const sameIds = (a: ShowPart[], b: ShowPart[]) =>
  a.length === b.length && a.every((part) => b.some((other) => other.id === part.id))

/**
 * Deleting a show deletes the parts that are on it only, and keeps the parts
 * shared with another show (and their files).
 *
 * 1. Files first (lib/services/file-removal.ts), one at a time, each committed
 *    on its own, because a Storage object cannot be rolled back: the show's
 *    show-level files, then every file of each sole part. A failure aborts
 *    with the show and parts kept; what was removed is invalidated.
 * 2. Then one transaction: lock the show, re-check the split (a part linked
 *    to another show, or added, since step 1 is a `conflict`: retry), detach
 *    the shared parts' files from the show (files.show_id cascades, and would
 *    take their rows and strand their objects), delete the sole parts (their
 *    tag, piece and show links cascade), delete the show (its tag links, part
 *    links and slug redirects cascade).
 * 3. Invalidate the show, every deleted part and every kept shared part.
 */
const runDeleteShow = guarded(
  'canManageShows',
  showIdSchema,
  async ({ id }, { db }) => {
    const [show] = await db.select({ id: shows.id, slug: shows.slug }).from(shows).where(eq(shows.id, id)).limit(1)
    if (!show) throw new NotFoundError('show')
    const planned = await showParts(db, show.id)

    const owners: FileOwner[] = [{ showId: show.id }, ...planned.sole.map((part) => ({ arrangementId: part.id }))]
    const { invalidateRemoved } = await removeOwnersFiles(db, owners)

    const { deleted, sole, shared } = await db.transaction(async (tx) => {
      await lockShow(tx, id)
      const current = await showParts(tx, id)
      if (!sameIds(current.sole, planned.sole) || !sameIds(current.shared, planned.shared)) {
        throw new ConflictError([{ path: 'id', message: "This show's parts changed. Try again." }])
      }
      if (current.shared.length > 0) {
        await tx
          .update(files)
          .set({ showId: null })
          .where(and(eq(files.showId, id), isNotNull(files.arrangementId)))
      }
      if (current.sole.length > 0) {
        await tx.delete(arrangements).where(inArray(arrangements.id, current.sole.map((part) => part.id)))
      }
      const [deleted] = await tx.delete(shows).where(eq(shows.id, id)).returning({ id: shows.id, slug: shows.slug })
      if (!deleted) throw new NotFoundError('show')
      return { deleted, ...current }
    })

    return {
      data: { id: deleted.id },
      invalidate: async () => {
        invalidateShow(deleted.id, deleted.slug)
        for (const part of sole) invalidateArrangement(part.id, part.slug, deleted.slug)
        // A kept part's page listed the deleted show among its shows.
        for (const part of shared) invalidateArrangement(part.id, part.slug, null)
        await invalidateRemoved()
      },
    }
  },
  'deleteShow'
)

export async function deleteShow(id: number): Promise<ActionResult<{ id: number }>> {
  return runDeleteShow({ id })
}

export type DeleteShowPreview = { partsDeleted: number; partsKept: number }

const runPreviewDeleteShow = guarded(
  'canManageShows',
  showIdSchema,
  async ({ id }, { db }) => {
    const [show] = await db.select({ id: shows.id }).from(shows).where(eq(shows.id, id)).limit(1)
    if (!show) throw new NotFoundError('show')
    const { sole, shared } = await showParts(db, id)
    return { data: { partsDeleted: sole.length, partsKept: shared.length } }
  },
  'previewDeleteShow'
)

/** What `deleteShow` would delete with the show, for the admin's confirm dialog. Read-only. */
export async function previewDeleteShow(id: number): Promise<ActionResult<DeleteShowPreview>> {
  return runPreviewDeleteShow({ id })
}

// ---------------------------------------------------------------------------

/*
 * Single-field writes from list views (tag picker, featured toggle). They do
 * not take `updatedAt`: they are last-writer-wins on purpose, like a checkbox.
 * They do bump `updated_at`, so an editor open on the same show gets `stale`
 * on its next save instead of silently undoing the change.
 */

const runSetShowTags = guarded(
  'canManageShows',
  setShowTagsSchema,
  async ({ showId, tagIds }, { db }) => {
    const row = await db.transaction(async (tx) => {
      await lockShow(tx, showId)
      await replaceTagLinks(tx, { showId }, tagIds)
      const [updated] = await tx
        .update(shows)
        .set({ updatedAt: new Date() })
        .where(eq(shows.id, showId))
        .returning(WRITE_COLUMNS)
      return updated
    })
    return { data: toWriteResult(row), invalidate: () => invalidateShow(row.id, row.slug) }
  },
  'setShowTags'
)

export async function setShowTags(showId: number, tagIds: number[]): Promise<ActionResult<ShowWriteResult>> {
  return runSetShowTags({ showId, tagIds })
}

const runSetFeatured = guarded(
  'canManageShows',
  setFeaturedSchema,
  async ({ showId, featured }, { db }) => {
    const [row] = await db
      .update(shows)
      .set({ featured, updatedAt: new Date() })
      .where(eq(shows.id, showId))
      .returning(WRITE_COLUMNS)
    if (!row) throw new NotFoundError('show')
    return { data: toWriteResult(row), invalidate: () => invalidateShow(row.id, row.slug) }
  },
  'setFeatured'
)

export async function setFeatured(showId: number, featured: boolean): Promise<ActionResult<ShowWriteResult>> {
  return runSetFeatured({ showId, featured })
}
