import { getTableColumns } from 'drizzle-orm';
import type { PgTable } from 'drizzle-orm/pg-core';
import { FilterField, FieldType, FilterOperator } from './types';

/**
 * Builds the filter fields a table offers, deriving everything about column
 * shape from Drizzle and taking everything about product intent from an
 * explicit allowlist.
 *
 * The split matters. "Which columns exist and what type are they" is something
 * Drizzle already knows, and restating it by hand is what let `type`, `price`
 * and `showId` sit in the arrangements filter list for nine months after those
 * columns stopped existing. "Which columns should a user be allowed to filter
 * on, in what order, described how" is a product decision that nothing can
 * infer, so it stays hand-written.
 *
 * Column keys are constrained to the table's actual columns, so naming a
 * column that does not exist is a type error rather than a runtime 500.
 */

type ColumnKey<T extends PgTable> = Extract<keyof T['_']['columns'], string>;

export interface ColumnFieldSpec<T extends PgTable> {
  key: ColumnKey<T>;
  /** Defaults to the key, de-camel-cased. */
  label?: string;
  description?: string;
  placeholder?: string;
  min?: number;
  max?: number;
  /** Flat URL param name for an enum field (catalog-params.ts). Defaults to the key. */
  param?: string;
  /** What each enum value reads as, where lib/filters/labels.ts's wording is not the one wanted. */
  optionLabels?: Record<string, string>;
  /** Sortable, but offers no filter: a condition on it is dropped. */
  sortOnly?: boolean;
}

export interface RelationFieldSpec {
  /**
   * Relation fields name no column, so they resolve only if the route handling
   * the request passes `buildTableQuery` a handler for this key. Offering one
   * without a handler produces a 400 at query time.
   */
  key: string;
  label?: string;
  description?: string;
  placeholder?: string;
}

/**
 * A filter no one column answers by equality (a duration bucket, "has audio").
 * It takes a flat param like an enum column; the read that offers it must pass
 * `buildTableQuery` a `virtual` handler for the key.
 */
export interface VirtualFieldSpec {
  key: string;
  label: string;
  description?: string;
  param?: string;
  enumValues: string[];
  optionLabels?: Record<string, string>;
  /** See FilterField.openValues; `enumValues` is then empty. */
  openValues?: boolean;
  maxValues?: number;
}

export interface FilterFieldsSpec<T extends PgTable> {
  columns: ColumnFieldSpec<T>[];
  virtual?: VirtualFieldSpec[];
  relations?: RelationFieldSpec[];
}

/**
 * Drizzle's `columnType` is the reliable discriminator here, not `dataType`.
 * `numeric` columns report `dataType: 'string'` because they are carried as
 * strings to avoid float precision loss, and treating price as a text filter
 * would silently drop its range operators.
 */
function fieldTypeOf(columnType: string): FieldType {
  switch (columnType) {
    case 'PgSerial':
    case 'PgInteger':
    case 'PgSmallInt':
    case 'PgBigInt53':
    case 'PgBigInt64':
    case 'PgNumeric':
    case 'PgReal':
    case 'PgDoublePrecision':
      return 'number';
    case 'PgBoolean':
      return 'boolean';
    case 'PgTimestamp':
    case 'PgTimestampString':
    case 'PgDate':
    case 'PgDateString':
    case 'PgTime':
      return 'date';
    case 'PgEnumColumn':
      return 'enum';
    case 'PgArray':
      return 'array';
    default:
      return 'text';
  }
}

/** The range of each integer column type; other number columns take any finite number. */
const INTEGER_LIMITS: Record<string, number> = { PgSmallInt: 32767, PgInteger: 2147483647, PgSerial: 2147483647 };

function numericOf(columnType: string): NonNullable<FilterField['numeric']> {
  const limit = INTEGER_LIMITS[columnType];
  return limit
    ? { integer: true, min: -limit - 1, max: limit }
    : { integer: false, min: -Number.MAX_VALUE, max: Number.MAX_VALUE };
}

const OPERATORS_BY_TYPE: Record<FieldType, FilterOperator[]> = {
  text: ['equals', 'contains', 'startsWith', 'endsWith', 'in', 'notIn', 'isNull', 'isNotNull'],
  number: ['equals', 'gt', 'gte', 'lt', 'lte', 'between', 'in', 'notIn', 'isNull', 'isNotNull'],
  date: ['equals', 'gt', 'gte', 'lt', 'lte', 'between', 'isNull', 'isNotNull'],
  boolean: ['equals', 'isNull', 'isNotNull'],
  enum: ['equals', 'in', 'notIn', 'isNull', 'isNotNull'],
  array: ['contains', 'in', 'notIn', 'isNull', 'isNotNull'],
  relation: ['equals', 'in', 'notIn', 'isNull', 'isNotNull'],
};

function defaultLabel(key: string): string {
  return key
    .replace(/([A-Z])/g, ' $1')
    .replace(/^./, str => str.toUpperCase())
    .replace(/_/g, ' ')
    .trim();
}

export function deriveFilterFields<T extends PgTable>(
  table: T,
  spec: FilterFieldsSpec<T>,
): FilterField[] {
  const columns = getTableColumns(table);

  const columnFields = spec.columns.map(({ key, label, description, placeholder, min, max, param, optionLabels, sortOnly }) => {
    const column = columns[key as keyof typeof columns] as
      | { columnType: string; enumValues?: readonly string[] }
      | undefined;

    // Unreachable through the type system, but the allowlist is data and this
    // module is the only thing standing between it and a query-time 500.
    if (!column) {
      throw new Error(`Filter field "${key}" is not a column on this table`);
    }

    const type = fieldTypeOf(column.columnType);
    const resolvedLabel = label ?? defaultLabel(key);

    const field: FilterField = {
      key,
      label: resolvedLabel,
      type,
      operators: sortOnly ? [] : OPERATORS_BY_TYPE[type],
      placeholder: placeholder ?? `Filter by ${resolvedLabel.toLowerCase()}...`,
    };

    if (type === 'enum' && column.enumValues) {
      field.enumValues = [...column.enumValues];
    }
    if (type === 'number') field.numeric = numericOf(column.columnType);
    if (description !== undefined) field.description = description;
    if (min !== undefined) field.min = min;
    if (max !== undefined) field.max = max;
    if (param !== undefined) field.param = param;
    if (optionLabels !== undefined) field.optionLabels = optionLabels;

    return field;
  });

  const relationFields = (spec.relations ?? []).map(({ key, label, description, placeholder }) => {
    const resolvedLabel = label ?? defaultLabel(key);
    const field: FilterField = {
      key,
      label: resolvedLabel,
      type: 'relation',
      operators: OPERATORS_BY_TYPE.relation,
      placeholder: placeholder ?? `Filter by ${resolvedLabel.toLowerCase()}...`,
    };
    if (description !== undefined) field.description = description;
    return field;
  });

  const virtualFields = (spec.virtual ?? []).map(
    (field): FilterField => ({ ...field, type: 'enum', operators: ['equals', 'in'], virtual: true }),
  );

  return [...columnFields, ...virtualFields, ...relationFields];
}
