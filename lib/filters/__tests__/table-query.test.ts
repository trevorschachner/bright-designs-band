import { describe, it, expect } from 'vitest'
import { sql, type SQL } from 'drizzle-orm'
import { PgDialect } from 'drizzle-orm/pg-core'
import { shows, arrangements } from '@/lib/database/schema'
import { buildTableQuery, UnknownFilterFieldError } from '../table-query'

// The seam is the pure plan builder: it turns a FilterState into a where clause
// and an order-by, and never touches a database. The thin executor around it is
// what runs the plan. Same split as guard() over resolveAuthorization().

const state = (conditions: any[] = [], sort: any[] = [], search?: string) =>
  ({ conditions, sort, search } as never)

describe('relation fields', () => {
  // SHOWS_FILTER_FIELDS offers `tags`, and the shows route passed it straight to
  // buildWhereClause, which looks the field up as a column, does not find one,
  // and throws. The route's catch turned that into a 500, so filtering shows by
  // tag has never worked from the UI.
  it('resolves a relation condition through its handler instead of as a column', () => {
    const plan = buildTableQuery(
      shows,
      state([{ field: 'tags', operator: 'in', values: [1, 2] }]),
      { relations: { tags: (ids) => sql`${shows.id} in (${ids.join(',')})` } }
    )
    expect(plan.where).toBeDefined()
  })
})

describe('unknown fields', () => {
  // A filter naming a column the table does not have is the client sending
  // something wrong, not the server breaking. QueryBuilder threw a bare Error
  // and both routes' catch-all turned it into a 500, which is how the dead
  // `type` and `price` filters presented for nine months.
  it('reports an unknown condition field as UnknownFilterFieldError', () => {
    expect(() =>
      buildTableQuery(shows, state([{ field: 'nonesuch', operator: 'equals', value: 'x' }]))
    ).toThrow(UnknownFilterFieldError)
  })

  it('reports an unknown sort field as UnknownFilterFieldError', () => {
    expect(() =>
      buildTableQuery(shows, state([], [{ field: 'nonesuch', direction: 'asc' }]))
    ).toThrow(UnknownFilterFieldError)
  })
})

describe('composition', () => {
  it('combines search, column conditions, relations and route-supplied predicates', () => {
    const plan = buildTableQuery(
      arrangements,
      state(
        [
          { field: 'tags', operator: 'in', values: [3] },
          { field: 'scene', operator: 'equals', value: 'Opener' },
        ],
        [{ field: 'title', direction: 'asc' }],
        'fanfare'
      ),
      {
        searchable: ['title', 'composer'],
        relations: { tags: (ids) => sql`${arrangements.id} in (${ids.join(',')})` },
        extra: [sql`1 = 1`],
      }
    )
    expect(plan.where).toBeDefined()
    // The chosen sort, then the primary-key tiebreaker.
    expect(plan.orderBy).toHaveLength(2)
  })

  it('sorts blanks last in both directions', () => {
    const render = (o: unknown) => new PgDialect().sqlToQuery(o as SQL).sql
    for (const direction of ['asc', 'desc'] as const) {
      const plan = buildTableQuery(shows, state([], [{ field: 'difficulty', direction }]), { defaultOrderBy: [] })
      expect(render(plan.orderBy[0])).toBe(`"shows"."difficulty" ${direction} nulls last`)
    }
  })

  it('returns no where clause and the default ordering for an empty filter state', () => {
    const fallback = [sql`${shows.displayOrder}`]
    const plan = buildTableQuery(shows, state(), { defaultOrderBy: fallback })
    expect(plan.where).toBeUndefined()
    expect(plan.orderBy).toBe(fallback)
  })

  it('ORs searchAlso predicates into the free-text search with the escaped pattern', () => {
    const seen: string[] = []
    const plan = buildTableQuery(shows, state([], [], 'small_band'), {
      searchable: ['title'],
      searchAlso: [(pattern) => { seen.push(pattern); return sql`tag ilike ${pattern}` }],
    })
    expect(seen).toEqual(['%small\\_band%'])
    const rendered = new PgDialect().sqlToQuery(plan.where as SQL).sql
    expect(rendered).toContain(' or ')
  })

  it('orders by a sort expression instead of the column when one is given, nulls last', () => {
    const render = (o: unknown) => new PgDialect().sqlToQuery(o as SQL).sql
    const seconds = sql`seconds_of(${shows.duration})`
    const plan = buildTableQuery(shows, state([], [{ field: 'duration', direction: 'desc' }]), {
      sortExpressions: { duration: seconds },
    })
    expect(render(plan.orderBy[0])).toBe('seconds_of("shows"."duration") desc nulls last')
  })
})

describe('unique tiebreaker (#129)', () => {
  // Postgres keeps no stable order among ties between LIMIT/OFFSET queries, so
  // a sort with ties ("Most popular", where most shows are 0) could repeat an
  // item on page 2 and skip another. Ending every chosen sort in the primary
  // key makes each page a fixed slice.
  const render = (o: unknown) => new PgDialect().sqlToQuery(o as SQL).sql

  it.each([
    ['shows', 'popularity', 'desc', shows],
    ['shows', 'duration', 'asc', shows],
    ['shows', 'title', 'asc', shows],
    ['arrangements', 'title', 'desc', arrangements],
    ['arrangements', 'durationSeconds', 'asc', arrangements],
  ] as const)('ends a chosen %s sort on %s %s in the primary key', (name, field, direction, table) => {
    const plan = buildTableQuery(table, state([], [{ field, direction }]))
    expect(render(plan.orderBy.at(-1))).toBe(`"${name}"."id" asc`)
  })

  it('ends a multi-column sort in the primary key once, after every chosen column', () => {
    const plan = buildTableQuery(
      shows,
      state([], [{ field: 'year', direction: 'desc' }, { field: 'popularity', direction: 'desc' }])
    )
    expect(plan.orderBy.map(render)).toEqual([
      '"shows"."year" desc nulls last',
      '"shows"."popularity" desc nulls last',
      '"shows"."id" asc',
    ])
  })

  it('adds no second key when the sort already ends in the primary key', () => {
    const plan = buildTableQuery(shows, state([], [{ field: 'id', direction: 'desc' }]))
    expect(plan.orderBy.map(render)).toEqual(['"shows"."id" desc nulls last'])
  })

  it('uses a sort expression and still ends in the primary key', () => {
    const plan = buildTableQuery(shows, state([], [{ field: 'duration', direction: 'asc' }]), {
      sortExpressions: { duration: sql`seconds_of(${shows.duration})` },
    })
    expect(plan.orderBy.map(render)).toEqual(['seconds_of("shows"."duration") asc nulls last', '"shows"."id" asc'])
  })
})
