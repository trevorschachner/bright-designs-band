'use client';

import { useState, useEffect, type ReactNode } from 'react';
import { Search, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { cn } from '@/lib/utils';
import type { FilterField, FilterState } from '@/lib/filters/types';
import { useCatalogUrlState } from '@/lib/hooks/use-catalog-url-state';
import { normalizeSearch } from '@/lib/filters/catalog-params';
import { trackClientEvent } from '@/lib/observability/track';
import { ARRANGEMENT_SORT_OPTIONS, optionLabel, sortValue, type SortOption } from '@/lib/filters/labels';

interface FilterBarProps {
  /** The allowlist from lib/filters/filter-definitions.ts, passed from the server page. */
  filterFields: FilterField[];
  /** The result count, server-rendered in its own Suspense boundary. */
  resultCount?: ReactNode;
  defaultLimit?: number;
  /** Enum fields offered as toggle chips, in order (e.g. scene, grade). */
  toggleFields?: string[];
  /** The years parts have: the Year chips (the field itself allows any year). */
  years?: number[];
  sortOptions?: SortOption[];
  searchPlaceholder?: string;
}

const TOGGLE_FIELDS = ['scene', 'grade', 'ensembleSize', 'length', 'audio', 'partYear', 'from'];

function selectedFor(conditions: FilterState['conditions'], field: string): string[] {
  const cond = conditions.find((c) => c.field === field);
  if (!cond) return [];
  if (cond.operator === 'in' && Array.isArray(cond.values)) return cond.values as string[];
  if (cond.operator === 'equals' && typeof cond.value === 'string') return [cond.value];
  return [];
}

/**
 * Inline catalog filters for the arrangements page: search, toggle chips per
 * enum field (Opener / Ballad / Closer, grade), a sort, the count and Clear
 * all. Same URL contract as FilterSidebar: a chip, the sort or Clear all
 * pushes a history entry at once; typing replaces after 300 ms. Reads
 * useSearchParams, so render it inside a <Suspense> boundary.
 */
export function FilterBar({
  filterFields,
  resultCount,
  defaultLimit,
  toggleFields = TOGGLE_FIELDS,
  years = [],
  sortOptions = ARRANGEMENT_SORT_OPTIONS,
  searchPlaceholder = 'Search titles, composers, arrangers...',
}: FilterBarProps) {
  const { filterState, setFilterState, isPending, hasPendingChange } = useCatalogUrlState({ filterFields, defaultLimit });
  const [searchValue, setSearchValue] = useState(filterState.search || '');

  // Follow the URL unless the user is mid-edit (see FilterSidebar).
  useEffect(() => {
    if (hasPendingChange()) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- TODO(#59-followup): URL-to-box resync depends on a pending-change ref; doing it in render changes resync timing
    setSearchValue((current) =>
      (normalizeSearch(current) ?? '') === (filterState.search ?? '') ? current : filterState.search || ''
    );
  }, [filterState.search, hasPendingChange]);

  const handleSearchChange = (value: string) => {
    setSearchValue(value);
    setFilterState({ ...filterState, search: value || undefined, page: 1 });
  };

  const handleSearchKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      setFilterState({ ...filterState, search: (e.target as HTMLInputElement).value || undefined, page: 1 }, { immediate: true });
    }
  };

  const clearSearch = () => {
    setSearchValue('');
    setFilterState({ ...filterState, search: undefined, page: 1 }, { immediate: true });
  };

  const toggleOption = (field: string, value: string) => {
    const current = new Set(selectedFor(filterState.conditions, field));
    if (current.has(value)) current.delete(value);
    else {
      current.add(value);
      trackClientEvent('filter_applied', { catalog: 'arrangements', field, value });
    }
    const others = filterState.conditions.filter((c) => c.field !== field);
    const next = current.size > 0 ? [...others, { field, operator: 'in' as const, value: undefined, values: [...current] }] : others;
    setFilterState({ ...filterState, conditions: next, page: 1 }, { immediate: true });
  };

  const handleSortChange = (value: string) => {
    const option = sortOptions.find((o) => o.value === value);
    setFilterState({ ...filterState, sort: option?.sort ? [option.sort] : [], page: 1 }, { immediate: true });
  };

  const active = Boolean(filterState.search) || filterState.conditions.length > 0 || filterState.sort.length > 0;
  const clearAll = () => {
    setSearchValue('');
    setFilterState({ search: undefined, conditions: [], sort: [], page: 1, limit: filterState.limit }, { immediate: true });
  };

  // A year in the URL that no part has still gets a chip, so it can be turned off.
  const yearValues = [...new Set([...years.map(String), ...selectedFor(filterState.conditions, 'partYear')])].sort().reverse();
  const groups = toggleFields
    .map((key) => filterFields.find((f) => f.key === key))
    .filter((f): f is FilterField => Boolean(f?.enumValues?.length))
    .map((field) => ({ field, values: field.key === 'partYear' ? yearValues : field.enumValues! }))
    .filter(({ values }) => values.length > 0);

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground w-4 h-4" aria-hidden="true" />
          <Input
            type="search"
            aria-label="Search arrangements"
            placeholder={searchPlaceholder}
            value={searchValue}
            onChange={(e) => handleSearchChange(e.target.value)}
            onKeyDown={handleSearchKeyDown}
            className="pl-10 pr-10 text-base sm:text-sm"
          />
          {searchValue && (
            <Button
              variant="ghost"
              size="sm"
              onClick={clearSearch}
              aria-label="Clear search"
              className="absolute right-1 top-1/2 -translate-y-1/2 h-8 w-8 p-0"
            >
              <X className="w-4 h-4" />
            </Button>
          )}
        </div>
        <Select value={sortValue(filterState.sort)} onValueChange={handleSortChange}>
          <SelectTrigger className="sm:w-44" aria-label="Sort by">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {sortOptions.map((option) => (
              <SelectItem key={option.value} value={option.value}>
                {option.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {groups.length > 0 && (
        <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
          {groups.map(({ field, values }) => {
            const selected = selectedFor(filterState.conditions, field.key);
            return (
              <div key={field.key} role="group" aria-label={field.label} className="flex flex-wrap items-center gap-2">
                <span className="text-sm font-medium mr-1">{field.label}</span>
                {values.map((value) => {
                  const on = selected.includes(value);
                  return (
                    <button
                      key={value}
                      type="button"
                      aria-pressed={on}
                      onClick={() => toggleOption(field.key, value)}
                      className={cn(
                        'h-9 rounded-full border px-3 text-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                        on ? 'border-action bg-action font-medium text-action-foreground' : 'border-border bg-background hover:bg-muted'
                      )}
                    >
                      {field.optionLabels?.[value] ?? optionLabel(field.key, value)}
                    </button>
                  );
                })}
              </div>
            );
          })}
        </div>
      )}

      {/* The toggles and the box already show what is on, so no chip row: one count and one Clear all. */}
      <div className="flex items-center gap-3">
        {resultCount !== undefined && (
          <p className="text-sm text-muted-foreground" aria-live="polite">
            {isPending ? 'Loading...' : resultCount}
          </p>
        )}
        {active && (
          <Button variant="ghost" size="sm" className="h-8" onClick={clearAll}>
            Clear all
          </Button>
        )}
      </div>
    </div>
  );
}
