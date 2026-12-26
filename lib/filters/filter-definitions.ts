import { shows, arrangements } from '@/lib/database/schema';
import { ARRANGEMENT_LENGTHS, type ArrangementLength } from '@/lib/validation/enums';
import { deriveFilterFields } from './filter-fields';
import { FilterField } from './types';

/**
 * Which columns users may filter on, in the order the UI shows them, and how
 * each one is described. Everything else about a field — its type, its
 * operators, an enum's members — is read off the Drizzle table at import time.
 *
 * Adding a filter means adding an entry here. Naming a column that does not
 * exist will not compile.
 */

/**
 * Every show field staff may filter or sort on, `price` included. Admin only:
 * the public catalog contract is SHOWS_FILTER_FIELDS below, which has no price
 * (pricing is quoted per program and never published).
 */
export const SHOWS_ADMIN_FILTER_FIELDS: FilterField[] = deriveFilterFields(shows, {
  columns: [
    {
      key: 'title',
      description: 'The name of the show',
      placeholder: 'Search by show title...',
    },
    {
      key: 'year',
      description: 'The year the show was created or premiered',
      placeholder: 'Filter by year...',
      min: 1900,
      max: new Date().getFullYear() + 10,
    },
    {
      key: 'difficulty',
      description:
        'The skill level required: Beginner (Grade 1-2), Intermediate (Grade 3-4), or Advanced (Grade 5+)',
      placeholder: 'Select difficulty level...',
    },
    {
      key: 'ensembleSize',
      label: 'Band size',
      description: 'The size of band the show was written for: small, medium or large',
      param: 'size',
    },
    {
      key: 'displayOrder',
      description: 'Custom display order for shows (lower numbers appear first)',
      min: 0,
    },
    {
      key: 'popularity',
      label: 'Popularity',
      description: 'Visitors and listeners over the last 90 days (PostHog, refreshed weekly)',
      min: 0,
    },
    {
      key: 'duration',
      description: 'The total duration or length of the show',
      placeholder: 'Filter by duration...',
    },
    {
      key: 'price',
      description: 'The purchase price of the show in USD',
      placeholder: 'Filter by price range...',
      min: 0,
      max: 10000,
    },
  ],
  // `tags` is the only relation either route resolves. `arrangements` was once
  // offered here with no defined meaning ("shows whose arrangements are
  // what?") and reached the query builder as an unknown column.
  relations: [
    {
      key: 'tags',
      description: 'Filter by tags or categories associated with the show',
      placeholder: 'Select tags...',
    },
  ],
});

/** Fields that are never part of the public catalog contract. */
const ADMIN_ONLY_SHOW_FIELDS = new Set(['price']);

/**
 * The public catalog allowlist for shows (`/shows`, public `GET /api/shows`).
 * No `price`: a public query cannot filter or sort on it, so the price cannot
 * be inferred from the order or the result set.
 */
export const SHOWS_FILTER_FIELDS: FilterField[] = SHOWS_ADMIN_FILTER_FIELDS.filter(
  (f) => !ADMIN_ONLY_SHOW_FIELDS.has(f.key)
);

const LENGTH_LABELS: Record<ArrangementLength, string> = { 'under-90s': '<1:30', '90s-to-3m': '1:30–3', 'over-3m': '3+' };

/** Every year a part may carry (the bounds in lib/validation/arrangements.ts). */
const ARRANGEMENT_YEARS = Array.from({ length: 201 }, (_, i) => String(1900 + i));

export const ARRANGEMENTS_FILTER_FIELDS: FilterField[] = deriveFilterFields(arrangements, {
  columns: [
    {
      key: 'title',
      description: 'The name of the arrangement',
      placeholder: 'Search by title...',
    },
    {
      key: 'scene',
      label: 'Part',
      description: 'The scene type (Opener, Ballad, Closer)',
      placeholder: 'Select scene...',
    },
    {
      key: 'grade',
      label: 'Grade',
      description: 'The grade band the part is written at (1-2, 3-4, 5+)',
    },
    {
      key: 'ensembleSize',
      label: 'Band size',
      description: 'The size of band the part is written for, in marching members',
      param: 'size',
      optionLabels: { small: 'Small (under 40)', medium: 'Medium (40–80)', large: 'Large (80+)' },
    },
    {
      key: 'durationSeconds',
      label: 'Length',
      description: 'The length of the part in seconds (sorting only)',
      min: 0,
    },
    {
      key: 'year',
      description: 'The year the part was written (sorting only)',
      sortOnly: true,
    },
  ],
  virtual: [
    {
      key: 'length',
      label: 'Length',
      enumValues: [...ARRANGEMENT_LENGTHS],
      optionLabels: LENGTH_LABELS,
    },
    { key: 'audio', label: 'Audio', enumValues: ['yes'], optionLabels: { yes: 'Has audio' } },
    // Keyed apart from the `year` column, which is the Newest sort.
    { key: 'partYear', label: 'Year', param: 'year', enumValues: ARRANGEMENT_YEARS },
    {
      key: 'from',
      label: 'Show',
      enumValues: ['show', 'standalone'],
      optionLabels: { show: 'From a show', standalone: 'Standalone' },
    },
  ],
  relations: [
    {
      key: 'tags',
      description: 'Filter by tags or categories associated with the arrangement',
      placeholder: 'Select tags...',
    },
  ],
});
