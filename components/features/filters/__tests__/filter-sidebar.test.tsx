import { act, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { FilterField } from '@/lib/filters/types'

/**
 * FilterSidebar writes its state to the URL. Typing in the search box is one
 * router.replace, 300 ms after the last keystroke; a discrete change (a
 * checkbox, the sort, Enter, Clear) is one router.push at once, so Back
 * undoes it. No second debounce in the search box, no fetch.
 */

const { replace, push, search } = vi.hoisted(() => ({ replace: vi.fn(), push: vi.fn(), search: { value: '' } }))
vi.mock('next/navigation', () => ({
  useRouter: () => ({ replace, push, prefetch: vi.fn() }),
  usePathname: () => '/shows',
  useSearchParams: () => new URLSearchParams(search.value),
}))

import { FilterSidebar } from '@/components/features/filters/filter-sidebar'
import { ActiveFilterChips } from '@/components/features/catalog/ActiveFilterChips'
import { showsFilterFields } from '@/lib/filters/filter-definitions'

const fields: FilterField[] = [
  { key: 'title', label: 'Title', type: 'text', operators: ['contains', 'equals'] },
  { key: 'year', label: 'Year', type: 'number', operators: ['equals', 'gt', 'lt'] },
  {
    key: 'difficulty',
    label: 'Difficulty',
    type: 'enum',
    operators: ['equals', 'in'],
    enumValues: ['Beginner', 'Intermediate', 'Advanced'],
  },
  {
    key: 'ensembleSize',
    label: 'Band size',
    type: 'enum',
    operators: ['equals', 'in'],
    enumValues: ['small', 'medium', 'large'],
    param: 'size',
  },
]

class ResizeObserverStub {
  observe() {}
  unobserve() {}
  disconnect() {}
}

beforeEach(() => {
  vi.useFakeTimers()
  vi.stubGlobal('ResizeObserver', ResizeObserverStub)
  vi.stubGlobal('fetch', vi.fn())
  replace.mockReset()
  push.mockReset()
  search.value = ''
})
afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

const searchBox = () => screen.getByPlaceholderText('Search shows...')

describe('FilterSidebar', () => {
  it('replaces the URL once, 300 ms after the last keystroke', () => {
    render(<FilterSidebar filterFields={fields} />)

    for (const text of ['g', 'go', 'gol', 'gold']) {
      fireEvent.change(searchBox(), { target: { value: text } })
      act(() => vi.advanceTimersByTime(100))
    }
    expect(replace).not.toHaveBeenCalled()

    act(() => vi.advanceTimersByTime(199))
    expect(replace).not.toHaveBeenCalled()

    act(() => vi.advanceTimersByTime(1))
    expect(replace).toHaveBeenCalledTimes(1)
    expect(replace).toHaveBeenCalledWith('/shows?search=gold', { scroll: false })

    act(() => vi.advanceTimersByTime(2000))
    expect(replace).toHaveBeenCalledTimes(1)
    expect(fetch).not.toHaveBeenCalled()
  })

  it('pushes a difficulty filter at once as a flat param and resets to page 1', () => {
    search.value = 'page=3'
    render(<FilterSidebar filterFields={fields} />)

    fireEvent.click(screen.getByRole('checkbox', { name: 'Beginner' }))

    expect(push).toHaveBeenCalledTimes(1)
    expect(push).toHaveBeenCalledWith('/shows?difficulty=beginner', { scroll: false })
    act(() => vi.advanceTimersByTime(1000))
    expect(replace).not.toHaveBeenCalled()
  })

  it('offers band size with visitor labels and writes it as size=', () => {
    search.value = 'difficulty=advanced'
    render(<FilterSidebar filterFields={fields} />)

    fireEvent.click(screen.getByRole('checkbox', { name: 'Small band' }))

    expect(push).toHaveBeenCalledWith('/shows?difficulty=advanced&size=small', { scroll: false })
  })

  it('reads an old JSON filters= link into the checkboxes', () => {
    search.value = new URLSearchParams({
      filters: JSON.stringify([{ field: 'difficulty', operator: 'in', values: ['Intermediate'] }]),
    }).toString()
    render(<FilterSidebar filterFields={fields} />)
    expect(screen.getByRole('checkbox', { name: 'Intermediate' })).toBeChecked()
  })

  it('commits at once on Enter', () => {
    render(<FilterSidebar filterFields={fields} />)
    fireEvent.change(searchBox(), { target: { value: 'apex' } })
    fireEvent.keyDown(searchBox(), { key: 'Enter' })
    expect(push).toHaveBeenCalledTimes(1)
    expect(push).toHaveBeenCalledWith('/shows?search=apex', { scroll: false })
    act(() => vi.advanceTimersByTime(1000))
    expect(push).toHaveBeenCalledTimes(1)
    expect(replace).not.toHaveBeenCalled()
  })

  it('does not navigate when the change leaves the URL as it is', () => {
    search.value = 'search=apex'
    render(<FilterSidebar filterFields={fields} />)
    expect(searchBox()).toHaveValue('apex')
    fireEvent.change(searchBox(), { target: { value: 'apex ' } })
    act(() => vi.advanceTimersByTime(300))
    expect(replace).not.toHaveBeenCalled()
  })

  it('keeps a trailing space while typing, after the URL lands without it', () => {
    const { rerender } = render(<FilterSidebar filterFields={fields} />)
    fireEvent.change(searchBox(), { target: { value: 'gold ' } })
    act(() => vi.advanceTimersByTime(300))
    expect(replace).toHaveBeenCalledWith('/shows?search=gold', { scroll: false })

    // The navigation lands: the URL now says search=gold.
    search.value = 'search=gold'
    rerender(<FilterSidebar filterFields={fields} />)
    expect(searchBox()).toHaveValue('gold ')

    fireEvent.change(searchBox(), { target: { value: 'gold r' } })
    act(() => vi.advanceTimersByTime(300))
    expect(replace).toHaveBeenLastCalledWith('/shows?search=gold+r', { scroll: false })
  })

  it('still follows the URL when it changes to a different search', () => {
    const { rerender } = render(<FilterSidebar filterFields={fields} />)
    expect(searchBox()).toHaveValue('')
    search.value = 'search=apex'
    rerender(<FilterSidebar filterFields={fields} />)
    expect(searchBox()).toHaveValue('apex')
  })

  it('gives two mounted sidebars (desktop + mobile sheet) distinct ids', () => {
    render(
      <>
        <FilterSidebar filterFields={fields} />
        <FilterSidebar filterFields={fields} />
      </>
    )
    const ids = [...document.querySelectorAll('[id]')].map((el) => el.id)
    expect(ids.length).toBeGreaterThan(4)
    expect(new Set(ids).size).toBe(ids.length)
    // Each label still points at its own control.
    const boxes = screen.getAllByRole('checkbox', { name: 'Beginner' })
    expect(boxes).toHaveLength(2)
    expect(boxes[0].id).not.toBe(boxes[1].id)
  })
})

describe('show filters whose values come from the data', () => {
  const themed = showsFilterFields({ space: 'Space' })
  const values = { showYear: ['2025', '2024'], includes: ['winds', 'sound-design'], parts: ['4'], theme: ['space'] }

  it('offers year, includes, number of parts and theme, only with the values given', () => {
    render(<FilterSidebar filterFields={themed} values={values} />)
    for (const group of ['Year', 'Includes', 'Number of parts', 'Theme']) {
      expect(screen.getByRole('group', { name: group })).toBeInTheDocument()
    }
    for (const name of ['2025', '2024', 'Winds', 'Sound design', '4 parts', 'Space']) {
      expect(screen.getByRole('checkbox', { name })).toBeInTheDocument()
    }
    expect(screen.queryByRole('checkbox', { name: '2023' })).not.toBeInTheDocument()
    expect(screen.queryByRole('checkbox', { name: 'Drill' })).not.toBeInTheDocument()
  })

  it.each([
    ['2025', '/shows?year=2025'],
    ['Sound design', '/shows?includes=sound-design'],
    ['4 parts', '/shows?parts=4'],
    ['Space', '/shows?theme=space'],
  ])('ticking %s writes %s', (name, href) => {
    render(<FilterSidebar filterFields={themed} values={values} />)
    fireEvent.click(screen.getByRole('checkbox', { name }))
    expect(push).toHaveBeenCalledWith(href, { scroll: false })
  })

  it('keeps a box for a chosen value no show has, so it can be unticked', () => {
    search.value = 'year=1999'
    render(<FilterSidebar filterFields={themed} values={values} />)
    expect(screen.getByRole('checkbox', { name: '1999' })).toBeChecked()
  })

  it('hides a group with nothing to offer', () => {
    render(<FilterSidebar filterFields={themed} />)
    for (const group of ['Year', 'Includes', 'Number of parts', 'Theme']) {
      expect(screen.queryByRole('group', { name: group })).not.toBeInTheDocument()
    }
  })

  it('labels the active chips and removes one', () => {
    search.value = 'year=2025&includes=sound-design&parts=4&theme=space'
    render(<ActiveFilterChips filterFields={themed} />)
    for (const name of [/^2025/, /^Sound design/, /^4 parts/, /^Space/]) {
      expect(screen.getByRole('button', { name })).toBeInTheDocument()
    }
    fireEvent.click(screen.getByRole('button', { name: /^Space/ }))
    expect(push).toHaveBeenCalledWith('/shows?year=2025&includes=sound-design&parts=4', { scroll: false })
  })

  it('shows no chip or box for a theme that does not exist', () => {
    search.value = 'theme=bogus&parts=4'
    render(
      <>
        <FilterSidebar filterFields={themed} values={values} />
        <ActiveFilterChips filterFields={themed} />
      </>
    )
    expect(screen.queryByRole('checkbox', { name: 'bogus' })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /bogus/ })).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: /^4 parts/ })).toBeInTheDocument()
  })
})
