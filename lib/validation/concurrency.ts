import { z } from 'zod'

/**
 * The `updatedAt` an editor loaded, echoed back on save for optimistic
 * concurrency (lib/actions/README.md). ISO 8601, `Z` or a `+HH:MM` offset.
 *
 * zod v4's datetime is stricter than v3's was: it requires seconds and a colon
 * in the offset, so `…T10:00Z` and `…+0200` are now rejected. Every stamp the
 * app sends comes from `Date#toISOString()` (lib/services/cache.ts `toIso`),
 * which always has both, so no real caller is affected.
 */
export const concurrencyStamp = z.iso.datetime({ offset: true, error: 'updatedAt must be an ISO timestamp' })

/** A row id from the browser: a positive integer, nothing else. */
export const rowId = z.number().int().positive()
