import { beforeEach, describe, expect, it, vi } from 'vitest'
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'

const push = vi.hoisted(() => vi.fn())
vi.mock('next/navigation', () => ({ useRouter: () => ({ push }) }))
const trackClientEvent = vi.hoisted(() => vi.fn())
vi.mock('@/lib/observability/track', () => ({ trackClientEvent }))
vi.mock('@/components/features/audio/AudioProvider', () => ({
  useAudioActions: () => ({ play: vi.fn(), pause: vi.fn() }),
  useAudioState: () => ({ track: null, playing: false }),
}))

import SearchPalette from '../SearchPalette'
import { SearchResults, customRequestHref } from '../SearchResults'
import type { SiteSearchResponse } from '@/lib/build/types'
import { resetCartCacheForTests } from '@/lib/build/cart'

const results: SiteSearchResponse = {
  query: 'gold',
  fuzzy: false,
  shows: [{ id: 5, slug: 'gold-rush', title: 'Gold Rush', year: 2025, parts: 3 }],
  arrangements: [
    { id: 2, slug: 'the-ecstasy-of-gold', title: 'The Ecstasy of Gold', scene: 'Ballad', durationSeconds: 140, composer: null, audioUrl: '/media/a.mp3', showId: 5, showTitle: 'Gold Rush', showSlug: 'gold-rush' },
  ],
  pieces: [{ id: 1, title: 'The Good, the Bad and the Ugly', composer: 'Ennio Morricone', arrangements: [{ slug: 'the-ecstasy-of-gold', title: 'The Ecstasy of Gold' }] }],
  collections: [{ slug: 'western-shows', title: 'Western marching band shows' }],
}
const nothing: SiteSearchResponse = { query: 'clair de lune', fuzzy: false, shows: [], arrangements: [], pieces: [], collections: [] }

const answer = (body: SiteSearchResponse) =>
  vi.fn(async () => new Response(JSON.stringify(body), { status: 200 })) as unknown as typeof fetch

beforeEach(() => {
  window.localStorage.clear()
  resetCartCacheForTests()
  push.mockReset()
  trackClientEvent.mockReset()
})

describe('SearchResults', () => {
  it('groups shows, arrangements and collections, and says which source piece matched', () => {
    render(<SearchResults results={results} source="test" />)
    expect(screen.getByRole('link', { name: 'Gold Rush' }).getAttribute('href')).toBe('/shows/gold-rush')
    expect(screen.getByRole('link', { name: 'The Ecstasy of Gold' }).getAttribute('href')).toBe('/arrangements/the-ecstasy-of-gold')
    expect(screen.getByText('Arranges The Good, the Bad and the Ugly (Ennio Morricone)')).toBeTruthy()
    expect(screen.getByRole('link', { name: 'Western marching band shows' }).getAttribute('href')).toBe('/collections/western-shows')
    expect(screen.getByRole('button', { name: 'Play The Ecstasy of Gold' })).toBeTruthy()
    expect(screen.queryByText(/We can write it/)).toBeNull()
  })

  it('adds an arrangement to the show from a result row', () => {
    render(<SearchResults results={results} source="test" />)
    fireEvent.click(screen.getByRole('button', { name: 'Add The Ecstasy of Gold to your show' }))
    expect(screen.getByRole('button', { name: 'Remove The Ecstasy of Gold from your show' })).toBeTruthy()
    expect(trackClientEvent).toHaveBeenCalledWith('build.line_added', expect.objectContaining({ kind: 'arrangement', source: 'test' }))
  })

  it('offers to write a song nothing matched, linking to the builder with the song filled in', () => {
    render(<SearchResults results={nothing} source="test" />)
    expect(screen.getByText(/Nothing in the catalog matches “clair de lune”/)).toBeTruthy()
    const link = screen.getByRole('link', { name: /Request a custom arrangement of “clair de lune”/ })
    expect(link.getAttribute('href')).toBe('/build?custom=clair%20de%20lune')
    expect(customRequestHref('a&b=c')).toBe('/build?custom=a%26b%3Dc')
  })
})

describe('SearchPalette', () => {
  it('searches as you type and works by keyboard alone', async () => {
    vi.stubGlobal('fetch', answer(results))
    const onOpenChange = vi.fn()
    render(<SearchPalette open onOpenChange={onOpenChange} />)
    const input = screen.getByRole('combobox', { name: 'Search shows and arrangements' })
    fireEvent.change(input, { target: { value: 'gold' } })
    await waitFor(() => expect(screen.getByRole('link', { name: 'Gold Rush' })).toBeTruthy())
    expect(vi.mocked(fetch).mock.calls[0][0]).toBe('/api/search?q=gold')
    expect(trackClientEvent).toHaveBeenCalledWith('search', { query: 'gold', results: 3, fuzzy: false, surface: 'palette' })

    fireEvent.keyDown(input, { key: 'ArrowDown' })
    await waitFor(() => expect(screen.getByRole('link', { name: 'Gold Rush' }).dataset.active).toBe('true'))
    fireEvent.keyDown(input, { key: 'ArrowDown' })
    const second = screen.getByRole('link', { name: 'The Ecstasy of Gold' })
    await waitFor(() => expect(second.dataset.active).toBe('true'))
    expect(input.getAttribute('aria-activedescendant')).toBe(second.id)
    fireEvent.keyDown(input, { key: 'ArrowUp' })
    fireEvent.keyDown(input, { key: 'ArrowUp' })
    await waitFor(() => expect(screen.getByRole('link', { name: 'Western marching band shows' }).dataset.active).toBe('true'))

    const clicked = vi.fn((event: Event) => event.preventDefault())
    screen.getByRole('link', { name: 'Western marching band shows' }).addEventListener('click', clicked)
    fireEvent.keyDown(input, { key: 'Enter' })
    expect(clicked).toHaveBeenCalled()
    expect(onOpenChange).toHaveBeenCalledWith(false)
  })

  it('Enter with nothing marked opens the results page; an empty search is recorded', async () => {
    vi.stubGlobal('fetch', answer(nothing))
    const onOpenChange = vi.fn()
    render(<SearchPalette open onOpenChange={onOpenChange} />)
    const input = screen.getByRole('combobox')
    fireEvent.change(input, { target: { value: 'clair de lune' } })
    await waitFor(() => expect(screen.getByText(/Nothing in the catalog matches/)).toBeTruthy())
    expect(trackClientEvent).toHaveBeenCalledWith('zero_results', { query: 'clair de lune', surface: 'palette' })

    fireEvent.change(input, { target: { value: 'x' } })
    await act(async () => {})
    fireEvent.keyDown(input, { key: 'Enter' })
    expect(push).not.toHaveBeenCalled()

    fireEvent.change(input, { target: { value: 'tango nuevo' } })
    fireEvent.keyDown(input, { key: 'Enter' })
    expect(push).toHaveBeenCalledWith('/search?q=tango%20nuevo')
    expect(onOpenChange).toHaveBeenCalledWith(false)
  })

  it('says so when search is down', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => new Response('{}', { status: 500 })) as unknown as typeof fetch)
    render(<SearchPalette open onOpenChange={vi.fn()} />)
    fireEvent.change(screen.getByRole('combobox'), { target: { value: 'gold' } })
    await waitFor(() => expect(screen.getByText(/Search is not answering/)).toBeTruthy())
  })
})
