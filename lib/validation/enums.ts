/**
 * Postgres enum values as plain tuples. lib/database/schema.ts builds its
 * pgEnums from these; client-side forms import them from here so drizzle
 * (pg-core) never reaches the browser bundle. Pure: no imports.
 */
export const GRADE_BANDS = ['1_2', '3_4', '5_plus'] as const
export const SHOW_DIFFICULTIES = ['Beginner', 'Intermediate', 'Advanced'] as const
export const ENSEMBLE_SIZES = ['small', 'medium', 'large'] as const
export const FILE_TYPES = ['image', 'audio', 'youtube', 'pdf', 'score', 'other'] as const
/** The `length=` buckets on /arrangements: <1:30, 1:30–3, 3+. */
export const ARRANGEMENT_LENGTHS = ['under-90s', '90s-to-3m', 'over-3m'] as const
export type ArrangementLength = (typeof ARRANGEMENT_LENGTHS)[number]

export const ARRANGEMENT_SCENES = ['Opener', 'Ballad', 'Closer'] as const

/** Tag facets (tags.kind). "Theme: " tags are themes. */
export const TAG_KINDS = ['theme', 'mood', 'genre', 'style', 'other'] as const

export type GradeBand = (typeof GRADE_BANDS)[number]
export type ShowDifficulty = (typeof SHOW_DIFFICULTIES)[number]
export type EnsembleSize = (typeof ENSEMBLE_SIZES)[number]
export type ArrangementScene = (typeof ARRANGEMENT_SCENES)[number]
export type TagKind = (typeof TAG_KINDS)[number]

export const SHOW_INCLUDES = ['winds', 'percussion', 'sound design', 'drill', 'choreography', 'props', 'graphic'] as const
export type ShowInclude = (typeof SHOW_INCLUDES)[number]
/** `includes=` in a URL: each SHOW_INCLUDES entry without its spaces. */
export const SHOW_INCLUDE_PARAMS = SHOW_INCLUDES.map((item) => item.replace(/ /g, '-'))
