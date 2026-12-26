import { describe, it, expect } from 'vitest'
import { parseCatalogQuery, serializeCatalogQuery, catalogHref } from '../catalog-params'
import { SHOWS_FILTER_FIELDS, ARRANGEMENTS_FILTER_FIELDS } from '../filter-definitions'

const fields = SHOWS_FILTER_FIELDS
const parse = (qs: string) => parseCatalogQuery(new URLSearchParams(qs), { fields, allowFeatured: true })
const serialize = (state: Parameters<typeof serializeCatalogQuery>[0]) => serializeCatalogQuery(state, 24, fields)

describe('flat catalog params', () => {
  it('writes enum filters as one readable param each, lower case, in enum order', () => {
    const qs = serialize({
      conditions: [
        { field: 'difficulty', operator: 'in', value: undefined, values: ['Intermediate', 'Beginner'] },
        { field: 'ensembleSize', operator: 'in', value: undefined, values: ['small'] },
      ],
      sort: [],
    })
    expect(qs).toBe('difficulty=beginner%2Cintermediate&size=small')
  })

  it('writes sort as field or -field', () => {
    expect(serialize({ conditions: [], sort: [{ field: 'popularity', direction: 'desc' }] })).toBe('sort=-popularity')
    expect(serialize({ conditions: [], sort: [{ field: 'title', direction: 'asc' }] })).toBe('sort=title')
  })

  it('reads the flat params back, matching enum members case-insensitively', () => {
    const filters = parse('difficulty=BEGINNER,advanced,nonsense&size=Small&sort=-year')
    expect(filters.conditions).toEqual([
      { field: 'difficulty', operator: 'in', values: ['Beginner', 'Advanced'] },
      { field: 'ensembleSize', operator: 'in', values: ['small'] },
    ])
    expect(filters.sort).toEqual([{ field: 'year', direction: 'desc' }])
  })

  it('round-trips', () => {
    const qs = 'search=space&difficulty=beginner&size=small%2Cmedium&sort=-popularity&page=2'
    expect(serialize(parse(qs))).toBe(qs)
  })

  it('drops a flat param with no known values', () => {
    expect(parse('difficulty=impossible&size=').conditions).toEqual([])
  })

  it('ignores an unknown sort field in the flat form', () => {
    expect(parse('sort=-price,secret').sort).toEqual([])
  })
})

describe('old JSON links keep working', () => {
  it('reads filters= and sort= JSON arrays', () => {
    const filters = parse(
      'filters=' +
        encodeURIComponent(JSON.stringify([{ field: 'difficulty', operator: 'in', values: ['Beginner'] }])) +
        '&sort=' +
        encodeURIComponent(JSON.stringify([{ field: 'duration', direction: 'desc' }]))
    )
    expect(filters.conditions).toEqual([{ field: 'difficulty', operator: 'in', values: ['Beginner'] }])
    expect(filters.sort).toEqual([{ field: 'duration', direction: 'desc' }])
  })

  it('rewrites an old JSON link into the flat form', () => {
    const old = parse(
      'filters=' + encodeURIComponent(JSON.stringify([{ field: 'difficulty', operator: 'equals', value: 'Advanced' }]))
    )
    expect(serialize(old)).toBe('difficulty=advanced')
  })

  it('a flat param wins over a JSON condition on the same field', () => {
    const filters = parse(
      'difficulty=beginner&filters=' +
        encodeURIComponent(JSON.stringify([{ field: 'difficulty', operator: 'in', values: ['Advanced'] }]))
    )
    expect(filters.conditions).toEqual([{ field: 'difficulty', operator: 'in', values: ['Beginner'] }])
  })

  it('keeps conditions the flat form cannot say in filters=', () => {
    const qs = serialize({
      conditions: [{ field: 'year', operator: 'gte', value: 2025 }],
      sort: [],
    })
    expect(qs).toBe('filters=' + encodeURIComponent(JSON.stringify([{ field: 'year', operator: 'gte', value: 2025 }])))
  })
})

describe('catalogHref', () => {
  it('is the bare path with nothing set', () => {
    expect(catalogHref('/shows', { conditions: [], sort: [], page: 1 }, 24, fields)).toBe('/shows')
  })

  it('works for arrangements scenes', () => {
    expect(
      catalogHref(
        '/arrangements',
        { conditions: [{ field: 'scene', operator: 'in', value: undefined, values: ['Ballad'] }], sort: [] },
        24,
        ARRANGEMENTS_FILTER_FIELDS
      )
    ).toBe('/arrangements?scene=ballad')
  })
})

describe('enum values are checked against the enum', () => {
  const json = (conditions: unknown[]) => 'filters=' + encodeURIComponent(JSON.stringify(conditions))

  it('drops a legacy JSON condition whose enum value is not a member', () => {
    expect(parse(json([{ field: 'ensembleSize', operator: 'equals', value: 'bogus' }])).conditions).toEqual([])
    expect(parse(json([{ field: 'difficulty', operator: 'in', values: ['Expert', 7, null] }])).conditions).toEqual([])
  })

  it('keeps only the members of a mixed list', () => {
    expect(parse(json([{ field: 'ensembleSize', operator: 'in', values: ['bogus', 'large'] }])).conditions).toEqual([
      { field: 'ensembleSize', operator: 'in', values: ['large'] },
    ])
  })

  it('drops unknown flat values too', () => {
    expect(parse('size=bogus,huge&difficulty=expert').conditions).toEqual([])
  })

  it('leaves non-enum fields alone', () => {
    expect(parse(json([{ field: 'year', operator: 'gte', value: 2025 }])).conditions).toEqual([
      { field: 'year', operator: 'gte', value: 2025 },
    ])
  })
})

describe('arrangement filter params', () => {
  const parseArrangements = (qs: string) => parseCatalogQuery(new URLSearchParams(qs), { fields: ARRANGEMENTS_FILTER_FIELDS })
  const href = (qs: string) => catalogHref('/arrangements', parseArrangements(qs), 24, ARRANGEMENTS_FILTER_FIELDS)

  it('round-trips each one as a flat param', () => {
    const qs = 'size=small&length=under-90s%2Cover-3m&audio=yes&year=2025%2C2026&from=standalone&sort=-year'
    expect(href(qs)).toBe(`/arrangements?${qs}`)
  })

  it('drops unknown values', () => {
    expect(parseArrangements('size=huge&length=2m&audio=no&year=25&from=album').conditions).toEqual([])
  })

  it('does not sort by a filter that is not a column', () => {
    expect(parseArrangements('sort=length,audio').sort).toEqual([])
    expect(parseArrangements('sort=-partYear,from').sort).toEqual([])
  })

  it('takes no operator but equals and in from filters=', () => {
    const filters = JSON.stringify([{ field: 'length', operator: 'notIn', values: ['over-3m'] }])
    expect(parseArrangements(`filters=${encodeURIComponent(filters)}`).conditions).toEqual([])
  })
})

describe('numbers in filters= are checked before they reach SQL', () => {
  const parseArrangements = (conditions: unknown[]) =>
    parseCatalogQuery(new URLSearchParams({ filters: JSON.stringify(conditions) }), { fields: ARRANGEMENTS_FILTER_FIELDS }).conditions

  // `year` is there to sort by; filtering by year is `year=`.
  it('does not filter on the sort-only year column', () => {
    for (const value of ['abc', 99999, 2025]) {
      expect(parseArrangements([{ field: 'year', operator: 'equals', value }])).toEqual([])
    }
    expect(parseArrangements([{ field: 'year', operator: 'isNull' }])).toEqual([])
  })

  it.each(['abc', '', 1.5, '1.5', 1e12, '99999999999', true, null])('drops %j on an integer column', (value) => {
    expect(parseArrangements([{ field: 'durationSeconds', operator: 'equals', value }])).toEqual([])
  })

  it('keeps numbers and numeric strings in range', () => {
    expect(parseArrangements([{ field: 'durationSeconds', operator: 'gte', value: '90' }])).toHaveLength(1)
    expect(parseArrangements([{ field: 'durationSeconds', operator: 'between', values: [0, 180] }])).toHaveLength(1)
  })

  it('keeps the smallint bounds on shows year', () => {
    const shows = (value: number) => parse(`filters=${encodeURIComponent(JSON.stringify([{ field: 'year', operator: 'equals', value }]))}`).conditions
    expect(shows(99999)).toEqual([])
    expect(shows(2025)).toHaveLength(1)
  })

  // Each of these threw in the query builder or the driver.
  it.each([
    { operator: 'between', values: [1, 'abc'] },
    { operator: 'between', value: 5 },
    { operator: 'equals', values: [5] },
  ])('drops an operand of the wrong shape: %j', (condition) => {
    expect(parseArrangements([{ field: 'durationSeconds', ...condition }])).toEqual([])
  })
})
