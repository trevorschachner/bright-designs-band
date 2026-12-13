# Validation schemas

Zod schemas in `lib/validation/` guard every API write. There are two kinds, and
mixing them up is what caused the defect this doc exists to prevent.

## The rule

**Generate the schema when it is meant to mirror a table. Hand-write it when it
is a wire contract that differs from storage by design.**

### Generated — `lib/validation/shows.ts`

`showSchema` is built with `drizzle-zod` from the `shows` table and `.pick()`ed
down to the columns `POST /api/shows` inserts. Column types, the difficulty
enum, and nullability all come from Drizzle. A key naming a column that does not
exist **fails to compile**.

It was previously hand-written, and it had drifted: it declared seven columns
that do not exist (`quantity`, `instrumentation`, `composer`, `arranger`,
`lyricist`, `songTitle`, `bpm`) and omitted nine that do. Nothing broke only
because the route enumerates its insert columns explicitly instead of spreading
the parsed body — one `...spread` away from a live defect. The filter schema had
the identical problem and cost nine months of broken filters before anyone
noticed.

### Hand-written — `lib/validation/contact.ts`

`contactSubmissionSchema` models the **public form payload**, not the
`contact_submissions` table. The handler maps `name` onto `firstName`/`lastName`
and `showInterest` onto `service`. Generating this from the table would force
the wire format to match storage and break the mapping.

The same applies to any schema describing what a client sends rather than what a
row looks like.

## Two traps

**`numeric` columns are strings.** Drizzle carries `numeric` as a string to
avoid float precision loss, so a generated schema accepts only strings for
`price`. Callers send numbers, because the old hand-written schema declared
`z.number()`. `showSchema` accepts both and normalises to the string form. A
naive generation would have silently 400'd every request setting a price.

**zod v4 renamed and reworded things.** The project moved from zod v3 to v4
(with `drizzle-zod` 0.8 and `@hookform/resolvers` 5) on 2026-12-12 (#47), to
clear a zod advisory fixed only in ≥ 4.6.6. Keep to the v4 API:

- Read `error.issues`; `error.errors` no longer exists. Use
  `z.flattenError(error)`, not the deprecated `error.flatten()`.
- Customise messages with `error`, not `message`, `errorMap`,
  `required_error` or `invalid_type_error`. A message only for a missing value
  is `error: (issue) => (issue.input === undefined ? '…' : undefined)`;
  returning `undefined` falls back to the default.
- zod's **default** messages changed wording (`Required` is now
  `Invalid input: expected string, received undefined`, and so on). Where an
  admin or visitor can actually see one, the old wording is written out
  explicitly and pinned by a test (`lib/validation/pieces.ts`,
  `lib/validation/files.ts`). Give any new user-facing rule its own message
  rather than relying on the default.
- `z.iso.datetime()` requires seconds and a colon in the offset, which v3 did
  not (`lib/validation/concurrency.ts`).
- `.strict()` is now a `z.never()` catchall, not an `unknownKeys` flag;
  `guarded()` in `lib/actions/_guarded.ts` checks for that.
- `@hookform/resolvers` below 5 detects a `ZodError` by its `.errors` array, so
  with zod v4 every client form would throw instead of showing field errors.
  `components/forms/__tests__` fail if that regresses.

## Trimming

Title fields `.trim()` at the schema boundary. `shows.slug` is generated from
`title`, so a trailing space becomes a bad URL, and exact-match filters and
ordering treat `'Foo '` and `'Foo'` as different values. 31 of 73 arrangement
titles and 9 show titles carried stray whitespace before this was added;
`drizzle/migrations/2026-08-23_trim_title_whitespace.sql` cleaned the existing
rows.

## Create is narrow on purpose

`createShow` (`lib/actions/shows.ts`; historically `POST /api/shows`, deleted
in SP3) accepts the fields the new-show form sends. The credit columns
(`commissioned`, `programCoordinator`, `percussionArranger`, `soundDesigner`,
`windArranger`, `drillWriter`), plus `featured`, `graphicUrl` and `youtubeUrl`,
are settable only through `updateShow` (historically the show update route).

Widening create would be inert until the form sends them, and a schema claiming
a capability the UI cannot exercise is the same kind of lie as a phantom column.
There are tests pinning both halves: the phantom fields are dropped, and the
edit-only fields are rejected at create.
