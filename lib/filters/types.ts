export type FilterOperator = 
  | 'equals'
  | 'contains'
  | 'startsWith'
  | 'endsWith'
  | 'gt'
  | 'gte'
  | 'lt'
  | 'lte'
  | 'in'
  | 'notIn'
  | 'between'
  | 'isNull'
  | 'isNotNull';

export type SortDirection = 'asc' | 'desc';

export type FieldType = 
  | 'text'
  | 'number'
  | 'date'
  | 'boolean'
  | 'enum'
  | 'array'
  | 'relation';

export interface FilterField {
  key: string;
  label: string;
  type: FieldType;
  operators: FilterOperator[];
  enumValues?: string[];
  placeholder?: string;
  min?: number;
  max?: number;
  description?: string; // Human-readable definition/explanation of the field
  /** The flat URL param for an enum field (`size` for ensembleSize). Defaults to the key. */
  param?: string;
  /** What each enum value reads as; defaults to `optionLabel` (./labels.ts). */
  optionLabels?: Record<string, string>;
  /** Names no column: the read supplies its predicate (lib/filters/table-query.ts `virtual`). Never sortable. */
  virtual?: boolean;
  /**
   * The values come from the data (theme names), so a URL may carry any
   * slug-shaped one; the read ignores those that name nothing.
   */
  openValues?: boolean;
  /** How many values a URL may carry for this field, so combinations cannot multiply cache keys. */
  maxValues?: number;
  /** What a number column can hold; an operand outside it never reaches SQL. */
  numeric?: { integer: boolean; min: number; max: number };
}

export interface FilterCondition {
  field: string;
  operator: FilterOperator;
  value: unknown;
  values?: unknown[]; // For 'in', 'notIn', 'between' operators
}

export interface SortCondition {
  field: string;
  direction: SortDirection;
}

export interface FilterState {
  search?: string;
  conditions: FilterCondition[];
  sort: SortCondition[];
  page?: number;
  limit?: number;
}

export interface PaginationInfo {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  hasNext: boolean;
  hasPrev: boolean;
}

export interface FilteredResponse<T> {
  data: T[];
  pagination: PaginationInfo;
  appliedFilters: FilterState;
}


// Preset filter configurations for common use cases
export interface FilterPreset {
  id: string;
  name: string;
  filters: FilterState;
  description?: string;
}
