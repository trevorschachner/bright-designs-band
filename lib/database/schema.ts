import { pgTable, serial, text, integer, numeric, timestamp, pgEnum, boolean, primaryKey, index, smallint, check, uuid, bigint, jsonb, date, type AnyPgColumn } from 'drizzle-orm/pg-core';
import { relations, sql } from 'drizzle-orm';
import type { BandSize, ChangeRequest, LineStatus, NewCustomBrief, RequestAttribution, RequestStatus } from '../validation/show-requests';
import { ARRANGEMENT_SCENES, ENSEMBLE_SIZES, FILE_TYPES, GRADE_BANDS, SHOW_DIFFICULTIES, TAG_KINDS, type TagKind } from '../validation/enums';

// Enums
// Values live in lib/validation/enums.ts so client forms can use them without drizzle.
export const gradeBandEnum = pgEnum('grade_band', GRADE_BANDS);
export const showDifficultyEnum = pgEnum('difficulty', SHOW_DIFFICULTIES);
export const ensembleSizeEnum = pgEnum('ensemble_size', ENSEMBLE_SIZES);
export const fileTypeEnum = pgEnum('file_type', FILE_TYPES);
export const arrangementSceneEnum = pgEnum('arrangement_scene', ARRANGEMENT_SCENES);

// Shows
export const shows = pgTable('shows', {
  id: serial('id').primaryKey(),
  // title is the canonical show name
  title: text('title').notNull(),
  // Unique in the database via shows_slug_unique_idx. Declared here so
  // drizzle-kit stops proposing to drop it: the constraint previously existed
  // only in hand-written SQL that was never applied, leaving uniqueness to
  // three separate application-level collision loops.
  slug: text('slug').notNull().unique(),
  description: text('description'),
  difficulty: showDifficultyEnum('difficulty'),
  graphicUrl: text('graphic_url'),
  youtubeUrl: text('youtube_url'),
  year: smallint('year'),
  featured: boolean('featured').default(false).notNull(),
  displayOrder: integer('display_order').default(0).notNull(),
  // Unique visitors + unique listeners over the last 90 days, from PostHog.
  // Written weekly by scripts/sync-show-popularity.ts; never edited by hand.
  popularity: integer('popularity').default(0).notNull(),
  commissioned: text('commissioned'),
  programCoordinator: text('program_coordinator'),
  percussionArranger: text('percussion_arranger'),
  soundDesigner: text('sound_designer'),
  windArranger: text('wind_arranger'),
  drillWriter: text('drill_writer'),
  duration: text('duration'),
  // Long-form program notes shown on the public page (paragraphs + "- " bullets).
  programNotes: text('program_notes'),
  ensembleSize: ensembleSizeEnum('ensemble_size'),
  // Comma-separated subset of SHOW_INCLUDES (lib/validation/enums.ts).
  includes: text('includes'),
  price: numeric('price', { precision: 10, scale: 2 }),
  thumbnailUrl: text('thumbnail_url'),
  videoUrl: text('video_url'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

// Arrangements
export const arrangements = pgTable('arrangements', {
  id: serial('id').primaryKey(),
  composer: text('composer'),
  arranger: text('arranger'), // Wind arranger / general arranger
  grade: gradeBandEnum('grade'),
  year: smallint('year'),
  durationSeconds: integer('duration_seconds'),
  description: text('description'),
  percussionArranger: text('percussion_arranger'),
  ensembleSize: ensembleSizeEnum('ensemble_size'),
  scene: arrangementSceneEnum('scene'),
  youtubeUrl: text('youtube_url'),
  commissioned: text('commissioned'),
  // The part's private full score for perusal (#101): a `files` row that is
  // kind `score`, private and on this part; set only by setPerusalScore
  // (lib/actions/files.ts), read by getPerusalScore (lib/services/perusal-scores.ts).
  // drizzle/migrations/2026-11-26_arrangements_perusal_score.sql.
  perusalScoreFileId: integer('perusal_score_file_id').references((): AnyPgColumn => files.id, { onDelete: 'set null' }),
  // Set in the part form (ArrangementForm). Read by the /arrangements default
  // order, which lists featured parts first (ARRANGEMENTS_DEFAULT_ORDER in
  // lib/services/arrangements.ts, #131), and by the admin part editor.
  // drizzle/migrations/2026-11-01_search_foundation.sql.
  featured: boolean('featured').default(false).notNull(),
  // Marked "legacy" but universally required: every consumer treats title as
  // the display name and interpolates it unguarded. Zero nulls exist, so the
  // constraint matches how the column is actually used.
  title: text('title').notNull(),
  // Public URL slug (/arrangements/<slug>); unique via arrangements_slug_unique_idx
  // (drizzle/migrations/2026-10-10_arrangements_slug.sql).
  slug: text('slug').notNull().unique(),
  // Written by the arrangements API but never read for ordering — reads use
  // showArrangements.orderIndex. Retained because 50 rows carry real values.
  displayOrder: integer('display_order').default(0).notNull(),
  // Added in drizzle/0003 (existing rows get now()). lib/actions/arrangements.ts
  // sets it on every update and compares it for optimistic concurrency.
  updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
});

// Files (unchanged)
export const files = pgTable('files', {
  id: serial('id').primaryKey(),
  fileName: text('file_name').notNull(),
  originalName: text('original_name').notNull(),
  fileType: fileTypeEnum('file_type').notNull(),
  fileSize: integer('file_size').notNull(), // in bytes
  mimeType: text('mime_type').notNull(),
  url: text('url').notNull(), // Supabase Storage URL
  storagePath: text('storage_path').notNull(), // Path in Supabase Storage
  showId: integer('show_id').references(() => shows.id, { onDelete: 'cascade' }),
  arrangementId: integer('arrangement_id').references(() => arrangements.id, { onDelete: 'cascade' }),
  isPublic: boolean('is_public').default(false).notNull(),
  description: text('description'),
  displayOrder: integer('display_order').default(0).notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
}, (table) => ({
  showIdIdx: index('files_show_id_idx').on(table.showId),
  arrangementIdIdx: index('files_arrangement_id_idx').on(table.arrangementId),
}));

export const tags = pgTable('tags', {
  id: serial('id').primaryKey(),
  name: text('name').notNull().unique(),
  // One of TAG_KINDS (lib/validation/enums.ts), checked by tags_kind_check
  // (drizzle/migrations/2026-11-01_search_foundation.sql).
  kind: text('kind').$type<TagKind>().default('other').notNull(),
  // Added in drizzle/0003 (existing rows get now()). lib/actions/tags.ts sets
  // it on every update and compares it for optimistic concurrency.
  updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
}, (table) => ({
  kindCheck: check('tags_kind_check', sql`${table.kind} in (${sql.raw(TAG_KINDS.map((k) => `'${k}'`).join(', '))})`),
}));

export const showsToTags = pgTable('shows_to_tags', {
  showId: integer('show_id').references(() => shows.id, { onDelete: 'cascade' }).notNull(),
  tagId: integer('tag_id').references(() => tags.id, { onDelete: 'cascade' }).notNull(),
}, (table) => ({
  pk: primaryKey({ columns: [table.showId, table.tagId] }),
}));

export const arrangementsToTags = pgTable('arrangements_to_tags', {
  arrangementId: integer('arrangement_id').references(() => arrangements.id, { onDelete: 'cascade' }).notNull(),
  tagId: integer('tag_id').references(() => tags.id, { onDelete: 'cascade' }).notNull(),
}, (table) => ({
  pk: primaryKey({ columns: [table.arrangementId, table.tagId] }),
}));

// Show ↔ Arrangements (ordered join)
export const showArrangements = pgTable('show_arrangements', {
  showId: integer('show_id').references(() => shows.id, { onDelete: 'cascade' }).notNull(),
  arrangementId: integer('arrangement_id').references(() => arrangements.id, { onDelete: 'cascade' }).notNull(),
  orderIndex: smallint('order_index').notNull(),
}, (table) => ({
  pk: primaryKey({ columns: [table.showId, table.arrangementId] }),
  idxShow: index('show_arrangements_show_idx').on(table.showId),
  idxArrangement: index('show_arrangements_arr_idx').on(table.arrangementId),
}));

// Pieces: the source works a part is built from ("Libertango", composer,
// copyright cost). Distinct from `arrangements`, which are show parts (Part 1–4,
// each with its own audio). One part draws on one or more pieces, and a piece
// can appear in several parts. Mirrors the "Pieces" tab of the Show Database
// sheet. See issue #51.
export const pieces = pgTable('pieces', {
  id: serial('id').primaryKey(),
  title: text('title').notNull(),
  composer: text('composer'),
  copyrightAmountUsd: numeric('copyright_amount_usd', { precision: 10, scale: 2 }),
  // Free text on purpose: the sheet uses values like "NYA" (not yet acquired),
  // "licensed" and "public domain", and the set is not settled yet.
  licensingStatus: text('licensing_status'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

// Arrangement (part) ↔ Pieces (ordered join)
export const arrangementPieces = pgTable('arrangement_pieces', {
  arrangementId: integer('arrangement_id').references(() => arrangements.id, { onDelete: 'cascade' }).notNull(),
  pieceId: integer('piece_id').references(() => pieces.id, { onDelete: 'cascade' }).notNull(),
  orderIndex: smallint('order_index').notNull(),
}, (table) => ({
  pk: primaryKey({ columns: [table.arrangementId, table.pieceId] }),
  idxArrangement: index('arrangement_pieces_arr_idx').on(table.arrangementId),
  idxPiece: index('arrangement_pieces_piece_idx').on(table.pieceId),
}));

export const resources = pgTable('resources', {
  id: serial('id').primaryKey(),
  title: text('title').notNull(),
  slug: text('slug').notNull().unique(),
  description: text('description'),
  fileUrl: text('file_url'),
  imageUrl: text('image_url'),
  isActive: boolean('is_active').default(true).notNull(),
  requiresContactForm: boolean('requires_contact_form').default(true).notNull(),
  downloadCount: integer('download_count').default(0).notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

// Old show slugs. When a show's slug changes, lib/actions/shows.ts records the
// previous one here so /shows/<old> 308s to the current URL
// (getSlugRedirect in lib/services/shows.ts). A slug that a show claims again
// has its row deleted, so a live slug never also redirects. Table from
// drizzle/0003; RLS policies in drizzle/migrations/2026-10-08_slug_redirects_rls.sql.
export const slugRedirects = pgTable('slug_redirects', {
  oldSlug: text('old_slug').primaryKey(),
  showId: integer('show_id').references(() => shows.id, { onDelete: 'cascade' }).notNull(),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
}, (table) => [
  index('slug_redirects_show_id_idx').on(table.showId),
]);

// Relations

export const showsRelations = relations(shows, ({ many }) => ({
  showsToTags: many(showsToTags),
  files: many(files),
  showArrangements: many(showArrangements),
}));

export const arrangementsRelations = relations(arrangements, ({ many }) => ({
  files: many(files),
  showArrangements: many(showArrangements),
  arrangementsToTags: many(arrangementsToTags),
  arrangementPieces: many(arrangementPieces),
}));

export const piecesRelations = relations(pieces, ({ many }) => ({
  arrangementPieces: many(arrangementPieces),
}));

export const arrangementPiecesRelations = relations(arrangementPieces, ({ one }) => ({
  arrangement: one(arrangements, {
    fields: [arrangementPieces.arrangementId],
    references: [arrangements.id],
  }),
  piece: one(pieces, {
    fields: [arrangementPieces.pieceId],
    references: [pieces.id],
  }),
}));

export const filesRelations = relations(files, ({ one }) => ({
  show: one(shows, {
    fields: [files.showId],
    references: [shows.id],
  }),
  arrangement: one(arrangements, {
    fields: [files.arrangementId],
    references: [arrangements.id],
  }),
}));

export const tagsRelations = relations(tags, ({ many }) => ({
  showsToTags: many(showsToTags),
  arrangementsToTags: many(arrangementsToTags),
}));

export const showsToTagsRelations = relations(showsToTags, ({ one }) => ({
  show: one(shows, {
    fields: [showsToTags.showId],
    references: [shows.id],
  }),
  tag: one(tags, {
    fields: [showsToTags.tagId],
    references: [tags.id],
  }),
}));

export const arrangementsToTagsRelations = relations(arrangementsToTags, ({ one }) => ({
  arrangement: one(arrangements, {
    fields: [arrangementsToTags.arrangementId],
    references: [arrangements.id],
  }),
  tag: one(tags, {
    fields: [arrangementsToTags.tagId],
    references: [tags.id],
  }),
}));

export const showArrangementsRelations = relations(showArrangements, ({ one }) => ({
  show: one(shows, {
    fields: [showArrangements.showId],
    references: [shows.id],
  }),
  arrangement: one(arrangements, {
    fields: [showArrangements.arrangementId],
    references: [arrangements.id],
  }),
}));

// Contact form submissions table
export const contactSubmissions = pgTable('contact_submissions', {
  id: serial('id').primaryKey(),
  firstName: text('first_name').notNull(),
  lastName: text('last_name').notNull(),
  email: text('email').notNull(),
  phone: text('phone'),
  service: text('service').notNull(), // existing-show, choreography, etc.
  message: text('message').notNull(),
  source: text('source').notNull().default('contact'),
  privacyAgreed: boolean('privacy_agreed').notNull().default(false),
  ipAddress: text('ip_address'),
  userAgent: text('user_agent'),
  emailSent: boolean('email_sent').notNull().default(false),
  emailSentAt: timestamp('email_sent_at'),
  emailError: text('email_error'),
  status: text('status').notNull().default('new'), // new, contacted, resolved, spam
  adminNotes: text('admin_notes'),
  interestedShowId: integer('interested_show_id').references(() => shows.id, { onDelete: 'set null' }),
  interestedArrangementId: integer('interested_arrangement_id').references(() => arrangements.id, { onDelete: 'set null' }),
  school: text('school'),
  // Where the form was sent from, and the page before that (lib/page-trail.ts).
  pageUrl: text('page_url'),
  referrerUrl: text('referrer_url'),
  // Result of the Attio sync (lib/integrations/attio.ts): the record the note
  // went on, or why it failed. Both null means it never ran (no API key).
  attioRecordUrl: text('attio_record_url'),
  attioError: text('attio_error'),
  attioSyncedAt: timestamp('attio_synced_at'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

// Per-IP counters for the public contact form (lib/rate-limit.ts). RLS is on
// with no policies; only the server writes it, over DATABASE_URL.
export const contactRateLimits = pgTable('contact_rate_limits', {
  ip: text('ip').notNull(),
  windowStart: timestamp('window_start', { withTimezone: true }).notNull(),
  count: integer('count').notNull().default(0),
}, (table) => ({
  pk: primaryKey({ columns: [table.ip, table.windowStart] }),
}));

// Named admin allowlist. Created by drizzle migration 0002; the seed, the RLS
// helper functions and the policies live in
// drizzle/migrations/2026-10-08_admin_users.sql. A row here is what grants
// admin access: lib/auth/roles.ts getUserRole() reads it per request, and RLS
// policies call public.is_admin_user() over it.
//
// Emails are stored lower-case (enforced by admin_users_email_lower) and every
// lookup compares against lower(<input>), so plain text equality is
// case-insensitive in effect.
export const adminUsers = pgTable('admin_users', {
  email: text('email').primaryKey(),
  role: text('role', { enum: ['owner', 'editor'] }).notNull(),
  addedBy: text('added_by'),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
}, () => [
  check('admin_users_email_lower', sql`email = lower(email)`),
  check('admin_users_role_check', sql`role in ('owner','editor')`),
]);

// Signed-but-not-yet-recorded uploads. lib/actions/uploads.ts signUpload
// inserts one (the server decides bucket, path, MIME and size), the browser
// PUTs the object, and completeUpload checks the object against this row
// before it writes the `files` row and deletes this one. Rows that never
// complete expire after 24 h (scripts/cleanup-pending-uploads.ts). Server-only:
// the app reaches it over DATABASE_URL; RLS is enabled with no policies, so
// PostgREST sees nothing. Table from drizzle/0004.
//
// `path` is the full object key inside `bucket` (root prefix included).
// show_id / arrangement_id carry no foreign keys: a show deleted mid-upload
// leaves the row for the cleanup script rather than cascading it away and
// orphaning the object.
export const pendingUploads = pgTable('pending_uploads', {
  id: uuid('id').primaryKey().defaultRandom(),
  bucket: text('bucket').notNull(),
  path: text('path').notNull(),
  expectedMime: text('expected_mime').notNull(),
  expectedSize: bigint('expected_size', { mode: 'number' }).notNull(),
  showId: integer('show_id'),
  arrangementId: integer('arrangement_id'),
  kind: text('kind').notNull(),
  isPublic: boolean('is_public').notNull(),
  // Display only: never used to build the path.
  originalName: text('original_name').notNull(),
  description: text('description'),
  displayOrder: integer('display_order').default(0).notNull(),
  // Admin emails are stored lower-case (admin_users), so text suffices.
  createdBy: text('created_by').notNull(),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  expiresAt: timestamp('expires_at', { withTimezone: true }).default(sql`now() + interval '24 hours'`).notNull(),
}, (table) => [
  index('pending_uploads_expires_at_idx').on(table.expiresAt),
]);

export const contactSubmissionsRelations = relations(contactSubmissions, ({ one }) => ({
  interestedShow: one(shows, {
    fields: [contactSubmissions.interestedShowId],
    references: [shows.id],
  }),
  interestedArrangement: one(arrangements, {
    fields: [contactSubmissions.interestedArrangementId],
    references: [arrangements.id],
  }),
}));

// Build a Show (#84, #85): a director's build, sent from /build. Server-only
// like contact_rate_limits: RLS is on with no policies, and the app reaches it
// over DATABASE_URL. Tables and checks from
// drizzle/migrations/2026-12-23_show_requests.sql.
//
// `token_hash` is the sha-256 of the token in the director's private link
// (/my-show/<token>, lib/build/token.ts); the token itself is never stored.
// `updated_at` is set by the writers (lib/build/requests.ts,
// lib/actions/show-requests.ts) and compared for optimistic concurrency.
export const showRequests = pgTable('show_requests', {
  id: uuid('id').primaryKey().defaultRandom(),
  tokenHash: text('token_hash').notNull().unique(),
  status: text('status').$type<RequestStatus>().notNull().default('draft'),
  directorName: text('director_name').notNull().default(''),
  directorEmail: text('director_email').notNull(),
  directorRole: text('director_role'),
  school: text('school'),
  season: text('season'),
  bandSize: jsonb('band_size').$type<BandSize>(),
  level: text('level'),
  services: text('services').array().notNull().default(sql`'{}'::text[]`),
  targetRuntime: text('target_runtime'),
  deadline: date('deadline'),
  notes: text('notes'),
  // Where the visitor came from (lib/page-trail.ts), for the Attio deal.
  attribution: jsonb('attribution').$type<RequestAttribution>(),
  // Result of the Attio sync (lib/integrations/attio.ts syncShowRequestToAttio).
  // The ids make a retry idempotent: a stored deal is never created twice.
  attioPersonId: text('attio_person_id'),
  attioDealId: text('attio_deal_id'),
  attioRecordUrl: text('attio_record_url'),
  attioSyncError: text('attio_sync_error'),
  attioSyncedAt: timestamp('attio_synced_at', { withTimezone: true }),
  emailError: text('email_error'),
  submittedAt: timestamp('submitted_at', { withTimezone: true }),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
}, (table) => [
  index('show_requests_status_idx').on(table.status, table.createdAt),
]);

// One movement of a build, in the director's order. `arrangement` lines keep
// the title, show and length as they were when the build was stored (the
// catalog can change or lose the part afterwards); `new_custom` lines carry
// their brief. `client_note` is shown to the director; `internal_note` never is.
export const showRequestItems = pgTable('show_request_items', {
  id: serial('id').primaryKey(),
  requestId: uuid('request_id').references(() => showRequests.id, { onDelete: 'cascade' }).notNull(),
  position: smallint('position').notNull(),
  kind: text('kind').$type<'arrangement' | 'new_custom'>().notNull(),
  arrangementId: integer('arrangement_id').references(() => arrangements.id, { onDelete: 'set null' }),
  fromShowId: integer('from_show_id').references(() => shows.id, { onDelete: 'set null' }),
  titleSnapshot: text('title_snapshot').notNull(),
  showTitleSnapshot: text('show_title_snapshot'),
  durationSecondsSnapshot: integer('duration_seconds_snapshot'),
  sceneSnapshot: text('scene_snapshot'),
  changes: jsonb('changes').$type<ChangeRequest[]>().notNull().default(sql`'[]'::jsonb`),
  brief: jsonb('brief').$type<NewCustomBrief>(),
  lineStatus: text('line_status').$type<LineStatus>().notNull().default('pending'),
  clientNote: text('client_note'),
  internalNote: text('internal_note'),
}, (table) => [
  index('show_request_items_request_idx').on(table.requestId, table.position),
]);

export const showRequestsRelations = relations(showRequests, ({ many }) => ({
  items: many(showRequestItems),
}));

export const showRequestItemsRelations = relations(showRequestItems, ({ one }) => ({
  request: one(showRequests, { fields: [showRequestItems.requestId], references: [showRequests.id] }),
  arrangement: one(arrangements, { fields: [showRequestItems.arrangementId], references: [arrangements.id] }),
}));

// Perusal scores (#102): which scores each visitor opened on which day, and
// who has already been refused that day. Read and written only by
// lib/scores/daily-cap.ts, over DATABASE_URL; RLS is on with no policies.
// `day` is the America/New_York calendar day (lib/scores/day.ts); `browser_id`
// is the random id in the signed score pass. Tables from
// drizzle/migrations/2026-12-26_perusal_score_views.sql.
export const perusalScoreViews = pgTable('perusal_score_views', {
  day: date('day').notNull(),
  email: text('email').notNull(),
  browserId: text('browser_id').notNull(),
  arrangementId: integer('arrangement_id').references(() => arrangements.id, { onDelete: 'cascade' }).notNull(),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
}, (table) => [
  primaryKey({ columns: [table.day, table.email, table.browserId, table.arrangementId] }),
  index('perusal_score_views_browser_idx').on(table.day, table.browserId),
  index('perusal_score_views_email_idx').on(table.email),
]);

export const perusalScoreCapHits = pgTable('perusal_score_cap_hits', {
  day: date('day').notNull(),
  email: text('email').notNull(),
  // The team's email about it: attempts started, and whether the last one failed.
  emailAttempts: smallint('email_attempts').notNull().default(1),
  emailFailed: boolean('email_failed').notNull().default(false),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
}, (table) => [primaryKey({ columns: [table.day, table.email] })]);
