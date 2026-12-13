/**
 * Resource (downloadable guide) reads. Inactive resources are drafts: only the
 * uncached admin read returns them. Every function throws on a database failure.
 *
 * A resource with `requiresContactForm` is lead capture: the visitor fills in
 * the contact form and the team sends the file. The public reads
 * (`getActiveResources`, `getResource`) therefore return `fileUrl: null` for
 * those rows; only the admin reads (`getResourcesPageForAdmin`,
 * `getResourceForAdmin`) carry the real URL.
 */

import { db } from '@/lib/database';
import { resources } from '@/lib/database/schema';
import { count, desc, eq, ilike, type SQL } from 'drizzle-orm';
import { likePattern } from '@/lib/filters/admin-search';
import { totalPagesFor } from '@/lib/filters/catalog-params';
import { TAGS } from '@/lib/cache-tags';
import { cachedRead, toIso } from './cache';
import type { CatalogPage } from './catalog';

export type ResourceRow = {
  id: number;
  title: string;
  slug: string;
  description: string | null;
  fileUrl: string | null;
  imageUrl: string | null;
  isActive: boolean;
  requiresContactForm: boolean;
  downloadCount: number;
  createdAt: string | null;
  updatedAt: string | null;
};

const RESOURCE_COLUMNS = {
  id: resources.id,
  title: resources.title,
  slug: resources.slug,
  description: resources.description,
  fileUrl: resources.fileUrl,
  imageUrl: resources.imageUrl,
  isActive: resources.isActive,
  requiresContactForm: resources.requiresContactForm,
  downloadCount: resources.downloadCount,
  createdAt: resources.createdAt,
  updatedAt: resources.updatedAt,
};

type RawResource = Omit<ResourceRow, 'createdAt' | 'updatedAt'> & {
  createdAt: Date | string | null;
  updatedAt: Date | string | null;
};

const serialise = (rows: RawResource[]): ResourceRow[] =>
  rows.map((r) => ({ ...r, createdAt: toIso(r.createdAt), updatedAt: toIso(r.updatedAt) }));

/** Public shape of a row: a gated resource's file link is withheld. */
const hideGatedUrl = (row: ResourceRow): ResourceRow =>
  row.requiresContactForm ? { ...row, fileUrl: null } : row;

async function fetchActiveResources(): Promise<ResourceRow[]> {
  const rows = await db
    .select(RESOURCE_COLUMNS)
    .from(resources)
    .where(eq(resources.isActive, true))
    .orderBy(desc(resources.createdAt));
  return serialise(rows).map(hideGatedUrl);
}

/** Active resources, newest first. Public: gated resources have `fileUrl: null`. */
// v3: v2 entries cached the gated URLs; a new key keeps them from being served.
export const getActiveResources = cachedRead('active-resources-v3', fetchActiveResources, {
  tags: () => [TAGS.resources],
  atBuildWithoutDb: [] as ResourceRow[],
});

/**
 * One page of every resource including drafts, newest first, optionally
 * filtered by title (`q`). Admin only, uncached. A page past the end (a stale
 * page after deletes) serves the last page; `page` in the result is the one
 * served, as in the catalog's pages.
 */
export async function getResourcesPageForAdmin({
  q,
  page,
  limit,
}: {
  q?: string;
  page: number;
  limit: number;
}): Promise<CatalogPage<ResourceRow>> {
  const where = q ? ilike(resources.title, likePattern(q)) : undefined;
  const countQuery = db.select({ count: count() }).from(resources);
  const [row] = await (where ? countQuery.where(where) : countQuery);
  const total = Number(row?.count ?? 0);
  const totalPages = totalPagesFor(total, limit);
  const served = Math.max(1, Math.min(page, totalPages));
  const base = db.select(RESOURCE_COLUMNS).from(resources);
  // `id` breaks createdAt ties so no row repeats or vanishes between pages.
  const rows = await (where ? base.where(where) : base)
    .orderBy(desc(resources.createdAt), desc(resources.id))
    .limit(limit)
    .offset((served - 1) * limit);
  return { rows: serialise(rows), total, page: served, pageSize: limit, totalPages };
}

/** A route id is a numeric primary key or a slug. */
function resourceWhere(idOrSlug: string): SQL {
  return /^\d+$/.test(idOrSlug) ? eq(resources.id, Number(idOrSlug)) : eq(resources.slug, idOrSlug);
}

async function fetchResource(idOrSlug: string): Promise<ResourceRow | null> {
  const [row] = await db.select(RESOURCE_COLUMNS).from(resources).where(resourceWhere(idOrSlug)).limit(1);
  return row ? serialise([row])[0] : null;
}

async function fetchPublicResource(idOrSlug: string): Promise<ResourceRow | null> {
  const row = await fetchResource(idOrSlug);
  return row ? hideGatedUrl(row) : null;
}

/**
 * One resource by id or slug, active or not, or null. Public: a gated
 * resource has `fileUrl: null`. Cached: the route decides who may see an
 * inactive one (staff only, never publicly cached) and gives staff the full
 * row from getResourceForAdmin. Every resource write calls
 * invalidateResources(), which expires this.
 */
// v2: v1 entries cached the gated URLs; a new key keeps them from being served.
export const getResource = cachedRead('resource-v2', fetchPublicResource, {
  tags: () => [TAGS.resources],
  atBuildWithoutDb: null as ResourceRow | null,
});

/** One resource by id or slug, drafts included, uncached. For the admin editor (it saves with `updatedAt`). */
export function getResourceForAdmin(idOrSlug: string): Promise<ResourceRow | null> {
  return fetchResource(idOrSlug);
}
