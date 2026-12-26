import { and, asc, getTableColumns, or, sql, type SQL } from 'drizzle-orm'
import { likePattern } from './admin-search'
import type { PgColumn, PgTable } from 'drizzle-orm/pg-core'
import { QueryBuilder } from './query-builder'
import type { FilterState } from './types'

/**
 * Turns a FilterState into the where clause and ordering a query needs.
 *
 * Pure on purpose. Executing the plan needs a database; deciding what the plan
 * is does not, which is what makes the decision testable. Same split as
 * guard() over resolveAuthorization().
 *
 * QueryBuilder left this work to its callers, and the two callers did it
 * differently: app/api/arrangements filtered relation conditions out and handled
 * `tags` with an exists subquery, app/api/shows passed everything through, so
 * filtering shows by `tags` or `arrangements` hit buildWhereClause's
 * "Column not found" throw and surfaced as a 500.
 */

/** A relation condition names no column. The caller supplies the predicate. */
export type RelationHandler = (ids: number[]) => SQL

export interface TableQueryOptions {
  /** Columns a free-text search should cover. */
  searchable?: string[]
  /**
   * More places a free-text search matches (OR'd with `searchable`), given the
   * escaped `%term%` pattern: e.g. an exists subquery over tag names.
   */
  searchAlso?: ((pattern: string) => SQL)[]
  /** Filter fields that are relations rather than columns, keyed by field name. */
  relations?: Record<string, RelationHandler>
  /** Filters no one column answers, keyed by field name: they get the chosen values. */
  virtual?: Record<string, (values: string[]) => SQL | undefined>
  /** Predicates the route adds itself, e.g. a `featured` flag. */
  extra?: SQL[]
  /**
   * Ordering to use when the caller asked for none. End it in the primary key:
   * a paged read needs a unique final key or pages can repeat and skip rows.
   */
  defaultOrderBy?: OrderBy[]
  /**
   * What to order by for a sort field when the bare column is wrong, e.g.
   * a text `m:ss` duration that must sort as seconds. Still nulls last.
   */
  sortExpressions?: Record<string, SQL>
}

/** Drizzle accepts a bare column or an SQL expression for ordering. */
export type OrderBy = SQL | PgColumn

export interface TableQueryPlan {
  where: SQL | undefined
  orderBy: OrderBy[]
}

export function buildTableQuery(
  table: PgTable,
  filterState: FilterState,
  options: TableQueryOptions = {}
): TableQueryPlan {
  const { searchable = [], searchAlso = [], relations = {}, virtual = {}, extra = [], defaultOrderBy = [], sortExpressions = {} } = options
  const predicates: SQL[] = []

  if (filterState.search && (searchable.length > 0 || searchAlso.length > 0)) {
    const columns = QueryBuilder.buildSearchCondition(table, filterState.search, searchable)
    const pattern = likePattern(filterState.search)
    const parts = [...(columns ? [columns] : []), ...searchAlso.map((build) => build(pattern))]
    if (parts.length === 1) predicates.push(parts[0])
    else if (parts.length > 1) predicates.push(or(...parts)!)
  }

  const conditions = filterState.conditions ?? []
  const columnConditions = conditions.filter(c => !(c.field in relations) && !(c.field in virtual))

  for (const condition of conditions) {
    const handler = relations[condition.field]
    if (!handler) continue
    const ids = (condition.values ?? [condition.value]).map(Number).filter(n => !Number.isNaN(n))
    if (ids.length > 0) predicates.push(handler(ids))
  }

  for (const condition of conditions) {
    const handler = virtual[condition.field]
    if (!handler) continue
    const predicate = handler((condition.values ?? [condition.value]).map(String))
    if (predicate) predicates.push(predicate)
  }

  if (columnConditions.length > 0) {
    // Check the fields before delegating. QueryBuilder throws a bare Error for a
    // missing column, which both routes' catch-all reported as a 500; naming the
    // failure lets a route answer 400 instead. The operator logic below it is
    // sound, so it keeps building the clause.
    for (const condition of columnConditions) {
      if (!(condition.field in table)) throw new UnknownFilterFieldError(condition.field)
    }
    const columnClause = QueryBuilder.buildWhereClause(table, columnConditions)
    if (columnClause) predicates.push(columnClause)
  }

  predicates.push(...extra)

  const where =
    predicates.length === 0 ? undefined : predicates.length === 1 ? predicates[0] : and(...predicates)

  const sort = filterState.sort ?? []
  const orderBy = sort.length > 0 ? buildOrderBy(table, sort, sortExpressions) : defaultOrderBy

  return { where, orderBy }
}

/**
 * The chosen sort, then the primary key. Postgres keeps no stable order among
 * ties between LIMIT/OFFSET queries, and the catalog sorts tie a lot (most
 * shows have popularity 0, many have no duration), so without a unique last
 * key page 2 could repeat an item from page 1 and skip another (#129).
 */
function buildOrderBy(table: PgTable, sort: FilterState['sort'], expressions: Record<string, SQL>): OrderBy[] {
  const chosen = sortTerms(table, sort, expressions)
  const key = primaryKeyOf(table)
  const last = sort[sort.length - 1]
  const endsInKey = last && !(last.field in expressions) && table[last.field as keyof typeof table] === key
  return !key || endsInKey ? chosen : [...chosen, asc(key)]
}

/** The table's single-column primary key, if it has one. */
function primaryKeyOf(table: PgTable): PgColumn | undefined {
  return Object.values(getTableColumns(table)).find((c) => c.primary)
}

function sortTerms(table: PgTable, sort: FilterState['sort'], expressions: Record<string, SQL>): OrderBy[] {
  return sort.map(entry => {
    const column = expressions[entry.field] ?? (table[entry.field as keyof typeof table] as PgColumn | undefined)
    if (!column) throw new UnknownFilterFieldError(entry.field)
    // Blanks last either way: Postgres puts nulls first on desc, which buried
    // the real values under every row with an unset field.
    return entry.direction === 'asc' ? sql`${column} asc nulls last` : sql`${column} desc nulls last`
  })
}

/** A filter naming something the table does not have is a bad request, not a server fault. */
export class UnknownFilterFieldError extends Error {
  constructor(readonly field: string) {
    super(`Unknown filter field: ${field}`)
    this.name = 'UnknownFilterFieldError'
  }
}
