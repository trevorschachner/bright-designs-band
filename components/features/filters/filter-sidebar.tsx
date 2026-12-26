'use client';

import { useState, useEffect, useId, type ReactNode } from 'react';
import { Search, X, RotateCcw, Filter } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Sheet, SheetClose, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from '@/components/ui/sheet';
import { Checkbox } from '@/components/ui/checkbox';
import { ScrollArea } from '@/components/ui/scroll-area';
import { FilterField, FilterState } from '@/lib/filters/types';
import { useCatalogUrlState } from '@/lib/hooks/use-catalog-url-state';
import { normalizeSearch } from '@/lib/filters/catalog-params';
import { trackClientEvent } from '@/lib/observability/track';
import { optionLabel, SHOW_SORT_OPTIONS, sortValue, type SortOption } from '@/lib/filters/labels';

interface FilterSidebarProps {
  /** The allowlist from lib/filters/filter-definitions.ts, passed from the server page. */
  filterFields: FilterField[];
  /**
   * The result count ("52 shows"), rendered by the server inside its own
   * Suspense boundary (the sidebar renders before the list's data is in).
   */
  resultCount?: ReactNode;
  defaultLimit?: number;
  isMobile?: boolean;
  /** The orders offered in the Sort menu. */
  sortOptions?: SortOption[];
  /** The values shows have, for the DATA_FIELDS groups (lib/services/shows.ts getShowFilterOptions). */
  values?: Record<string, string[]>;
}

/** Enum fields offered as checkbox groups, in this order. */
const CHECKBOX_FIELDS = ['difficulty', 'ensembleSize', 'showYear', 'includes', 'parts', 'theme'];
/** Groups that offer only the values passed in, never every value the field allows. */
const DATA_FIELDS = new Set(['showYear', 'includes', 'parts', 'theme']);
/** Used when a field definition carries no enum members (tests, older callers). */
const FALLBACK_VALUES: Record<string, string[]> = { difficulty: ['Beginner', 'Intermediate', 'Advanced'] };

function selectedFor(conditions: FilterState['conditions'], field: string): string[] {
  const cond = conditions.find((c) => c.field === field);
  if (!cond) return [];
  if (cond.operator === 'in' && Array.isArray(cond.values)) return cond.values as string[];
  if (cond.operator === 'equals' && typeof cond.value === 'string') return [cond.value];
  return [];
}

/**
 * The show catalog's filter controls. State lives in the URL
 * (useCatalogUrlState): a checkbox, the sort or Clear all pushes a history
 * entry at once, so Back undoes it; typing in the search box replaces the URL
 * after one 300 ms debounce. The server page re-renders the list. Reads
 * useSearchParams, so the page must render it inside a <Suspense> boundary.
 */
export function FilterSidebar({
  filterFields,
  resultCount,
  defaultLimit,
  isMobile = false,
  sortOptions = SHOW_SORT_OPTIONS,
  values: dataValues = {},
}: FilterSidebarProps) {
  const { filterState, setFilterState, isPending, hasPendingChange } = useCatalogUrlState({ filterFields, defaultLimit });
  const [searchValue, setSearchValue] = useState(filterState.search || '');
  // The desktop sidebar and the mobile sheet are both mounted (a CSS
  // breakpoint picks one), so every id is prefixed per instance.
  const idPrefix = useId();
  const ids = {
    search: `${idPrefix}-search`,
    sort: `${idPrefix}-sort`,
    option: (field: string, value: string) => `${idPrefix}-${field}-${value}`,
  };

  // Follow the URL (back/forward, a chip removed elsewhere) unless the user is
  // mid-edit: then the box keeps what they typed.
  // Compare normalised: the URL stores `gold` for a box reading `gold `, and
  // overwriting the box with it would eat the space the user just typed.
  useEffect(() => {
    if (hasPendingChange()) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- TODO(#59-followup): URL-to-box resync depends on a pending-change ref; doing it in render changes resync timing
    setSearchValue((current) =>
      (normalizeSearch(current) ?? '') === (filterState.search ?? '') ? current : filterState.search || ''
    );
  }, [filterState.search, hasPendingChange]);

  // Typing debounces and replaces; everything else is a discrete step.
  const handleSearchChange = (value: string) => {
    setSearchValue(value);
    setFilterState({ ...filterState, search: value || undefined, page: 1 });
  };

  const handleSearchKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      setFilterState(
        { ...filterState, search: (e.target as HTMLInputElement).value || undefined, page: 1 },
        { immediate: true }
      );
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
      trackClientEvent('filter_applied', { catalog: 'shows', field, value });
    }
    const others = filterState.conditions.filter((c) => c.field !== field);
    const next = current.size > 0 ? [...others, { field, operator: 'in' as const, value: undefined, values: [...current] }] : others;
    setFilterState({ ...filterState, conditions: next, page: 1 }, { immediate: true });
  };

  const handleSortChange = (value: string) => {
    const option = sortOptions.find((o) => o.value === value);
    setFilterState({ ...filterState, sort: option?.sort ? [option.sort] : [], page: 1 }, { immediate: true });
  };

  const clearAllFilters = () => {
    setSearchValue('');
    setFilterState({ search: undefined, conditions: [], sort: [], page: 1, limit: filterState.limit }, { immediate: true });
  };

  const activeFilterCount = filterState.conditions.length + (filterState.search ? 1 : 0) + filterState.sort.length;
  const currentSort = sortValue(filterState.sort);
  const groups = CHECKBOX_FIELDS.map((key) => filterFields.find((f) => f.key === key))
    .filter((f): f is FilterField => Boolean(f))
    .map((field) => {
      const selected = selectedFor(filterState.conditions, field.key);
      const offered = DATA_FIELDS.has(field.key)
        ? (dataValues[field.key] ?? [])
        : (field.enumValues ?? FALLBACK_VALUES[field.key] ?? []);
      // A value in the URL that nothing has still gets a box, so it can be turned off.
      return { field, selected, values: [...new Set([...offered, ...selected])] };
    })
    .filter(({ values }) => values.length > 0);

  // Held as an element, not declared as a component. Declaring it as a component
  // here gave it a new function identity on every render, so React saw a new
  // type, tore down the whole sidebar and rebuilt it. The search input was
  // destroyed and re-created on the first keystroke, which dropped focus and
  // sent every character after it to the document body.
  const controls = (
    <div className="space-y-6 py-4">
      {!isMobile && <h2 className="text-lg font-semibold">Filters</h2>}

      {/* Search */}
      <div className="space-y-2">
        <Label htmlFor={ids.search} className="text-sm font-medium">
          Search
        </Label>
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground w-4 h-4" aria-hidden="true" />
          <Input
            id={ids.search}
            type="search"
            placeholder="Search shows..."
            value={searchValue}
            onChange={(e) => handleSearchChange(e.target.value)}
            onKeyDown={handleSearchKeyDown}
            // 16px on phones so iOS does not zoom into the box.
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
      </div>

      {groups.map(({ field, values, selected }) => {
        return (
          <fieldset key={field.key} className="space-y-3">
            <legend className="text-sm font-medium">{field.label}</legend>
            {field.key === 'difficulty' && (
              <p className="text-xs text-muted-foreground -mt-1">Beginner is grade 2 and under, Intermediate 3–4, Advanced 5+.</p>
            )}
            <div className="grid grid-cols-1 gap-2">
              {values.map((value) => {
                const checked = selected.includes(value);
                return (
                  <div
                    key={value}
                    className={`flex items-center gap-3 text-sm rounded-md border px-3 py-2 transition-colors ${
                      checked ? 'border-action bg-action/10 font-medium text-foreground' : 'border-border'
                    }`}
                  >
                    <Checkbox
                      checked={checked}
                      id={ids.option(field.key, value)}
                      onCheckedChange={() => toggleOption(field.key, value)}
                    />
                    <label htmlFor={ids.option(field.key, value)} className="flex-1 select-none cursor-pointer">
                      {field.optionLabels?.[value] ?? optionLabel(field.key, value)}
                    </label>
                  </div>
                );
              })}
            </div>
          </fieldset>
        );
      })}

      {/* Sort */}
      <div className="space-y-2">
        <Label htmlFor={ids.sort} className="text-sm font-medium">
          Sort by
        </Label>
        <Select value={currentSort} onValueChange={handleSortChange}>
          <SelectTrigger id={ids.sort}>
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

      {!isMobile && resultCount !== undefined && (
        <p className="text-sm text-muted-foreground" aria-live="polite">
          {isPending ? 'Loading...' : resultCount}
        </p>
      )}
    </div>
  );

  if (isMobile) {
    return (
      <Sheet>
        <SheetTrigger asChild>
          <Button variant="outline" className="w-full sm:w-auto">
            <Filter className="w-4 h-4 mr-2" />
            Filters
            {activeFilterCount > 0 && (
              <Badge variant="secondary" className="ml-2 text-xs">
                {activeFilterCount}
              </Badge>
            )}
          </Button>
        </SheetTrigger>
        {/* No autofocus: focusing the search box would open the phone keyboard over the filters. */}
        <SheetContent side="left" className="w-full sm:w-[400px] p-0 flex flex-col" onOpenAutoFocus={(e) => e.preventDefault()}>
          <SheetHeader className="px-4 pt-6 pb-2">
            <SheetTitle>Filters</SheetTitle>
          </SheetHeader>
          <ScrollArea className="flex-1 px-4">{controls}</ScrollArea>
          <div className="border-t p-4 flex gap-3">
            {activeFilterCount > 0 && (
              <Button variant="outline" className="flex-1" onClick={clearAllFilters}>
                Clear all
              </Button>
            )}
            <SheetClose asChild>
              <Button className="flex-1">{isPending ? 'Loading...' : <>See {resultCount}</>}</Button>
            </SheetClose>
          </div>
        </SheetContent>
      </Sheet>
    );
  }

  // Desktop: sticks below the 66 px site header, so nothing slides under it.
  return (
    <aside className="w-80 flex-shrink-0 border-r border-border bg-muted/30 sticky top-[66px] h-[calc(100vh-66px)] flex flex-col">
      <ScrollArea className="flex-1 px-4">{controls}</ScrollArea>
      {activeFilterCount > 0 && (
        <div className="border-t p-4">
          <Button variant="outline" className="w-full" onClick={clearAllFilters}>
            <RotateCcw className="w-4 h-4 mr-2" />
            Clear all filters
          </Button>
        </div>
      )}
    </aside>
  );
}
