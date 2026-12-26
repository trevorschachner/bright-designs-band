# Context

## What the site is for

brightdesigns.band is a catalog of marching band shows that Bright Designs resells, plus an admin area where the three owners (Trevor Schachner, Brighton Barrineau, Ryan Wilhite) manage that catalog. Visitors browse shows, listen to part previews, and send an inquiry through the contact form. They can also build their own show at `/build`: parts from any show, changes to any of them, and new music to be written, sent to the team as one request.

## Data model

Defined in `lib/database/schema.ts`.

- `shows` -> `show_arrangements` -> `arrangements` (the "parts") -> `arrangement_pieces` -> `pieces` (source music).
- `tags`, joined through `shows_to_tags` and `arrangements_to_tags`. Each tag has a `kind` (theme, mood, genre, style, other), the facet it filters under.
- A part with no `show_arrangements` row is a standalone part, edited at `/admin/arrangements/<id>`.
- `arrangement_search` and `show_search`: materialized views behind catalog search (`lib/services/search.ts`), rebuilt after every catalog write.
- `files` (audio, images, documents) and `resources` (downloadable and educational items).
- Each part has one **Perusal score** slot, `arrangements.perusal_score_file_id`: its full score PDF, always a private `files` row. Set in the show editor (`setPerusalScore`), read by `getPerusalScore` (`lib/services/perusal-scores.ts`). Visitors get it only stamped, from `/scores/<arrangement slug>`, with a **score pass** (signed 30-day cookie set by `POST /api/scores/request`) and at most 15 parts a day (`perusal_score_views`, `perusal_score_cap_hits`). The button is `components/features/scores/`; a combined PDF uploaded to several parts of a show (same file name and size) is labelled **Full show score** (`getPerusalScoreKinds`).
- `contact_submissions` (inquiries) and `contact_rate_limits` (Postgres-backed limiter for `/api/contact`, show builds and score requests).
- `show_requests` and `show_request_items`: a **show build** a director put together at `/build`. One row per request (who, their band, status, the Attio ids), one per line. A line is a catalog part (with the title, show and length as they were when it was stored, and the changes asked for) or a **new custom piece** (the director's brief). The director's private link is `/my-show/<token>`; only the token's sha-256 is stored, and archiving a request turns the link off. RLS is on with no policies: only the server reads these tables.

## Where things live

- `app/`: routes. `app/admin/` is the admin (dashboard, shows, arrangements, pieces, tags, resources, show requests, inquiries, users), `app/api/` the route handlers (public GETs, `/api/contact`, `/api/scores/*`, `/api/export/*`, the private-file download route; no admin writes).
- `lib/build/`: the show builder. `cart.ts` (the build in the browser's `localStorage`), `requests.ts` (stores a sent build or a draft), `actions.ts` (the two public Server Actions, `submitShowRequest` and `saveDraft`), `notify.ts` (emails, Attio, analytics, after the response). Screens are in `components/features/build/`.
- `lib/scores/`: perusal score requests. `pass.ts` (the signed cookie), `daily-cap.ts`, `stamp.ts` (the PDF stamp), `access.ts` (the one decision behind `/scores/<slug>` and `/api/scores/<slug>/access`), `follow-up.ts` (analytics, Attio and the limit email, after the response).
- Site search: the header palette (⌘K or `/`, `components/features/search/`, loaded on first open), `/search?q=` and `GET /api/search?q=`, all over `searchSite` in `lib/services/build-catalog.ts`. A search with no match links to `/build?custom=<song>`, which opens the new-custom-piece form.
- `lib/actions/`: Server Actions, the only way the admin writes (`guarded()`: permission, strict schema, invalidate after commit). See `lib/actions/README.md`.
- `lib/services/`: cached read layer for public pages, plus uncached admin reads (`lib/services/admin.ts`) and cache invalidation (`invalidate.ts`). `lib/database/`: Drizzle schema and raw queries.
- `lib/validation/`: zod schemas for the actions.
- `lib/auth/guard.ts`: the single authorization decision, `authorize(permission)`. Adapters: `guard()` for route handlers (401/403/500), `requireAdminPage()` (`lib/auth/page-guard.ts`) for the admin layout and pages, `guarded()` for Server Actions.
- `lib/env.ts` (public helpers) and `lib/env.server.ts` (zod-validated server env via `getEnv()`).
- `lib/security-headers.mjs`: security headers including a report-only CSP.
- `proxy.ts`: Next 16 proxy (auth-code redirect, legacy `/shows/:id` redirect).
- `drizzle/`: schema migrations; `drizzle/migrations/` hand-written SQL.

## Auth

Supabase magic link for sign-in. Admin access is an allowlist: a row in `admin_users` (email, role `owner` or `editor`), read on every request by `lib/auth/roles.ts`, with permissions per role in `lib/auth/permissions.ts`. No row means no access. Owners manage the list at `/admin/users`. RLS uses the same table (`is_admin_user()`, `is_admin_owner()`).

## Writes and files

Admin writes are Server Actions (`lib/actions/*`), not API routes. Uploads: `signUpload` validates and records a `pending_uploads` row and returns a signed URL; the browser uploads straight to Storage; `completeUpload` verifies the object and writes the `files` row. Public files live in the public bucket ("Bright Designs"); private files in the private bucket ("private"), reachable only through `/api/files/<id>/download` (staff, 60 s signed URL) and, for perusal scores, stamped through `/scores/<arrangement slug>`.

## Caching

Public pages use ISR and tagged `unstable_cache` reads in `lib/services/`. Every action invalidates through one helper in `lib/services/invalidate.ts` after its write commits (table in `lib/services/README.md`). Admin reads are uncached.

## Current program

Decisions behind it are in `docs/adr/0001-overhaul-program.md`.

- #57 SP0: security hotfixes (private-file cache leak, contact spam relay, unvalidated show PUT, headers, redirects). Done.
- #58 SP1: codebase diet and toolchain (dead UI and deps, one client each, Turbopack, React 19, env schema, docs).
- #59 SP2: public performance and SEO (server-rendered catalog, tag caching and invalidation, JSON-LD, sitemap).
- #60 SP3: admin overhaul (allowlist roles, Server Actions, editor split, safe uploads, private bucket).
- #61 SP4: sheet sync and observability (nightly export plus on-demand button to the Show Database, deploy status, error flush).
- #62 SP5: content and GEO (llms.txt, AI crawlers, program notes, articles, case studies).
