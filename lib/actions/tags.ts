'use server'

import { eq } from 'drizzle-orm'
import { collectionsUsingTag } from '@/lib/collections'
import { tags } from '@/lib/database/schema'
import { invalidateTags } from '@/lib/services/invalidate'
import { toIso } from '@/lib/services/cache'
import { createTagSchema, tagIdSchema, updateTagSchema } from '@/lib/validation/tags'
import { assertFresh, guarded, InvalidError, NotFoundError } from './_guarded'
import type { ActionResult } from './result'
import type { TagKind } from '@/lib/validation/enums'

/**
 * Tag writes. guard('canManageTags') → strict schema → write →
 * invalidateTags after commit. Tag names are unique (tags_name_unique): a
 * duplicate is `conflict`. See ./README.md.
 *
 * A tag a collection page filters on (lib/collections.ts) cannot be renamed or
 * deleted here: collections match by exact name, so the page would match no
 * shows and 404. That is `invalid`, with a message naming the page (#130).
 */

export type TagWriteResult = { id: number; name: string; kind: TagKind; updatedAt: string }

const COLUMNS = { id: tags.id, name: tags.name, kind: tags.kind, updatedAt: tags.updatedAt }

const toResult = (row: { id: number; name: string; kind: TagKind; updatedAt: Date | string }): TagWriteResult => ({
  id: row.id,
  name: row.name,
  kind: row.kind,
  updatedAt: toIso(row.updatedAt) ?? '',
})

/** Throws InvalidError when a collection filters on this tag name. */
function assertNotCollectionTag(name: string): void {
  const pages = collectionsUsingTag(name)
  if (pages.length === 0) return
  const titles = pages.map((c) => `"${c.h1}"`).join(' and ')
  const noun = pages.length === 1 ? 'collection page' : 'collection pages'
  throw new InvalidError([{ path: 'name', message: `This tag drives the ${titles} ${noun}; change lib/collections.ts first.` }])
}

const runCreateTag = guarded(
  'canManageTags',
  createTagSchema,
  async ({ name, kind }, { db }) => {
    const [row] = await db.insert(tags).values({ name, ...(kind ? { kind } : {}) }).returning(COLUMNS)
    return { data: toResult(row), invalidate: () => invalidateTags() }
  },
  'createTag'
)

export async function createTag(input: { name: string; kind?: TagKind }): Promise<ActionResult<TagWriteResult>> {
  return runCreateTag(input)
}

const runUpdateTag = guarded(
  'canManageTags',
  updateTagSchema,
  async ({ id, name, kind, updatedAt }, { db }) => {
    const row = await db.transaction(async (tx) => {
      const [current] = await tx
        .select({ name: tags.name, updatedAt: tags.updatedAt })
        .from(tags)
        .where(eq(tags.id, id))
        .limit(1)
        .for('update')
      if (!current) throw new NotFoundError('tag')
      assertFresh(current.updatedAt, updatedAt, 'tag')
      if (current.name !== name) assertNotCollectionTag(current.name)
      const [updated] = await tx
        .update(tags)
        .set({ name, ...(kind ? { kind } : {}), updatedAt: new Date() })
        .where(eq(tags.id, id))
        .returning(COLUMNS)
      return updated
    })
    return { data: toResult(row), invalidate: () => invalidateTags() }
  },
  'updateTag'
)

/** Renames a tag (and sets its kind when given). `updatedAt` is the value the caller loaded; a changed tag is `stale`. */
export async function updateTag(input: { id: number; name: string; kind?: TagKind; updatedAt: string }): Promise<ActionResult<TagWriteResult>> {
  return runUpdateTag(input)
}

const runDeleteTag = guarded(
  'canManageTags',
  tagIdSchema,
  async ({ id }, { db }) => {
    const deleted = await db.transaction(async (tx) => {
      const [current] = await tx.select({ name: tags.name }).from(tags).where(eq(tags.id, id)).limit(1).for('update')
      if (!current) throw new NotFoundError('tag')
      assertNotCollectionTag(current.name)
      // Show and part links go with it (FK cascades).
      const [row] = await tx.delete(tags).where(eq(tags.id, id)).returning({ id: tags.id })
      if (!row) throw new NotFoundError('tag')
      return row
    })
    return { data: { id: deleted.id }, invalidate: () => invalidateTags() }
  },
  'deleteTag'
)

export async function deleteTag(id: number): Promise<ActionResult<{ id: number }>> {
  return runDeleteTag({ id })
}
