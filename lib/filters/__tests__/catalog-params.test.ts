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
