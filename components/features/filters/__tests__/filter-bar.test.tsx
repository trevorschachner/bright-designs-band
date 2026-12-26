import { fireEvent, render, screen, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { ARRANGEMENTS_FILTER_FIELDS } from '@/lib/filters/filter-definitions'

/** The arrangements filter chips write the flat params (lib/filters/catalog-params.ts). */

const { push, search } = vi.hoisted(() => ({ push: vi.fn(), search: { value: '' } }))
vi.mock('next/navigation', () => ({
  useRouter: () => ({ replace: vi.fn(), push, prefetch: vi.fn() }),
  usePathname: () => '/arrangements',
  useSearchParams: () => new URLSearchParams(search.value),
}))
vi.mock('@/lib/observability/track', () => ({ trackClientEvent: vi.fn() }))

import { FilterBar } from '@/components/features/filters/filter-bar'
import { trackClientEvent } from '@/lib/observability/track'

class ResizeObserverStub {
  observe() {}
  unobserve() {}
  disconnect() {}
}

beforeEach(() => {
  vi.stubGlobal('ResizeObserver', ResizeObserverStub)
  push.mockReset()
  search.value = ''
})
afterEach(() => vi.unstubAllGlobals())

const renderBar = () => render(<FilterBar filterFields={ARRANGEMENTS_FILTER_FIELDS} years={[2026, 2025]} />)
const chip = (group: string, name: string) =>
  within(screen.getByRole('group', { name: group })).getByRole('button', { name })

describe('FilterBar', () => {
  it.each([
    ['Band size', 'Small (under 40)', 'size=small'],
    ['Band size', 'Medium (40–80)', 'size=medium'],
    ['Band size', 'Large (80+)', 'size=large'],
    ['Length', '<1:30', 'length=under-90s'],
    ['Length', '1:30–3', 'length=90s-to-3m'],
    ['Length', '3+', 'length=over-3m'],
    ['Audio', 'Has audio', 'audio=yes'],
    ['Year', '2026', 'year=2026'],
    ['Show', 'From a show', 'from=show'],
    ['Show', 'Standalone', 'from=standalone'],
  ])('%s: %s writes %s and is tracked', (group, name, qs) => {
    renderBar()
    fireEvent.click(chip(group, name))
    expect(push).toHaveBeenCalledWith(`/arrangements?${qs}`, { scroll: false })
    expect(trackClientEvent).toHaveBeenCalledWith('filter_applied', expect.objectContaining({ catalog: 'arrangements' }))
  })

  it('shows the chips the URL has on as pressed', () => {
    search.value = 'size=large&year=2025'
    renderBar()
    expect(chip('Band size', 'Large (80+)')).toHaveAttribute('aria-pressed', 'true')
    expect(chip('Year', '2025')).toHaveAttribute('aria-pressed', 'true')
    expect(chip('Year', '2026')).toHaveAttribute('aria-pressed', 'false')
  })

  it('keeps a year in the URL that no part has, so it can be turned off', () => {
    search.value = 'year=1999'
    renderBar()
    fireEvent.click(chip('Year', '1999'))
    expect(push).toHaveBeenCalledWith('/arrangements', { scroll: false })
  })

  it('has no Year group when no part has a year', () => {
    render(<FilterBar filterFields={ARRANGEMENTS_FILTER_FIELDS} years={[]} />)
    expect(screen.queryByRole('group', { name: 'Year' })).toBeNull()
  })

  it('keeps the years newest first when the URL adds one', () => {
    search.value = 'year=2027'
    renderBar()
    const years = within(screen.getByRole('group', { name: 'Year' })).getAllByRole('button')
    expect(years.map((b) => b.textContent)).toEqual(['2027', '2026', '2025'])
  })
})
