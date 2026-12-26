// @vitest-environment jsdom
import { beforeEach, describe, expect, it, vi } from 'vitest'
import {
  CART_STORAGE_KEY,
  addArrangement,
  addCustom,
  addShow,
  cartStore,
  emptyCart,
  hasArrangement,
  moveLine,
  parseCart,
  refreshLines,
  removeLine,
  removeShow,
  resetCartCacheForTests,
  setChanges,
  toLineInputs,
} from '../cart'
import type { BuildArrangement } from '../types'
import { MAX_LINES } from '@/lib/validation/show-requests'

const part = (id: number, extra: Partial<BuildArrangement> = {}): BuildArrangement => ({
  id,
  slug: `part-${id}`,
  title: `Part ${id}`,
  scene: null,
  durationSeconds: 100,
  composer: null,
  audioUrl: null,
  showId: null,
  showTitle: null,
  showSlug: null,
  ...extra,
})

const NOW = new Date('2026-12-23T12:00:00')

beforeEach(() => {
  window.localStorage.clear()
  resetCartCacheForTests()
})

describe('cart changes', () => {
  it('adds an arrangement once', () => {
    const one = addArrangement(emptyCart(NOW), part(1))
    expect(one.lines).toHaveLength(1)
    expect(addArrangement(one, part(1))).toBe(one)
    expect(hasArrangement(one, 1)).toBe(true)
  })

  it('stops at the line limit', () => {
    let cart = emptyCart(NOW)
    for (let id = 1; id <= MAX_LINES + 3; id++) cart = addArrangement(cart, part(id))
    expect(cart.lines).toHaveLength(MAX_LINES)
    expect(addCustom(cart, { songTitle: 'x', artist: '', link: '', notes: '', role: null })).toBe(cart)
  })

  it('adds a whole show as one line per part, skipping parts already there', () => {
    const start = addArrangement(emptyCart(NOW), part(2))
    const cart = addShow(start, { id: 5, title: 'Gold Rush' }, [part(1), part(2), part(3)])
    expect(cart.lines.map((l) => l.key)).toEqual(['a:2', 'a:1', 'a:3'])
    expect(cart.lines.map((l) => (l.kind === 'arrangement' ? l.fromShowId : 'x'))).toEqual([null, 5, 5])
    expect(cart.lines[1]).toMatchObject({ showTitle: 'Gold Rush' })
  })

  it('removing show 5 leaves arrangement 5 alone', () => {
    let cart = addArrangement(emptyCart(NOW), part(5))
    cart = addShow(cart, { id: 5, title: 'Gold Rush' }, [part(1), part(2)])
    const after = removeShow(cart, 5)
    expect(after.lines.map((l) => l.key)).toEqual(['a:5'])
  })

  it('removes and reorders lines, ignoring moves off either end', () => {
    let cart = emptyCart(NOW)
    for (const id of [1, 2, 3]) cart = addArrangement(cart, part(id))
    expect(moveLine(cart, 2, 0).lines.map((l) => l.key)).toEqual(['a:3', 'a:1', 'a:2'])
    expect(moveLine(cart, 0, -1)).toBe(cart)
    expect(moveLine(cart, 2, 3)).toBe(cart)
    expect(removeLine(cart, 'a:2').lines.map((l) => l.key)).toEqual(['a:1', 'a:3'])
    expect(removeLine(cart, 'a:9')).toBe(cart)
  })

  it('refresh takes the catalog’s title and marks a missing part', () => {
    let cart = addArrangement(emptyCart(NOW), part(1))
    cart = addArrangement(cart, part(2))
    const fresh = refreshLines(cart, [part(1, { title: 'Renamed' })])
    expect(fresh.lines[0]).toMatchObject({ title: 'Renamed', unavailable: false })
    expect(fresh.lines[1]).toMatchObject({ unavailable: true })
    expect(refreshLines(fresh, [part(1, { title: 'Renamed' })])).toBe(fresh)
  })

  it('sends ids and the director’s words, never the display snapshot', () => {
    let cart = addArrangement(emptyCart(NOW), part(1, { title: 'Shown title' }))
    cart = setChanges(cart, 'a:1', [{ kind: 'length', note: 'Cut it' }])
    cart = addCustom(cart, { songTitle: 'Clair de Lune', artist: 'Debussy', link: '', notes: '', role: 'Ballad' }, 'c:one')
    expect(toLineInputs(cart)).toEqual([
      { kind: 'arrangement', arrangementId: 1, fromShowId: null, changes: [{ kind: 'length', note: 'Cut it' }] },
      { kind: 'new_custom', songTitle: 'Clair de Lune', artist: 'Debussy', link: '', notes: '', role: 'Ballad' },
    ])
  })
})

describe('stored cart', () => {
  it('treats an older version, junk and a tampered entry as an empty cart', () => {
    const good = addArrangement(emptyCart(NOW), part(1))
    expect(parseCart(JSON.stringify(good), NOW).lines).toHaveLength(1)
    expect(parseCart(JSON.stringify({ ...good, version: 0 }), NOW).lines).toEqual([])
    expect(parseCart('{not json', NOW).lines).toEqual([])
    expect(parseCart(JSON.stringify({ ...good, lines: [{ kind: 'arrangement', key: 'a:1' }] }), NOW).lines).toEqual([])
    expect(parseCart(null, NOW).plan.season).toBe('2027')
  })

  it('saves each change and returns the same snapshot until the next one', () => {
    cartStore.update((cart) => addArrangement(cart, part(1)))
    const first = cartStore.getSnapshot()
    expect(first.lines).toHaveLength(1)
    expect(cartStore.getSnapshot()).toBe(first)
    expect(JSON.parse(window.localStorage.getItem(CART_STORAGE_KEY)!).lines).toHaveLength(1)
    cartStore.clear()
    expect(cartStore.getSnapshot().lines).toEqual([])
  })

  it('hears a change made in another tab', () => {
    const listener = vi.fn()
    const unsubscribe = cartStore.subscribe(listener)
    const other = addArrangement(emptyCart(NOW), part(7))
    window.localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(other))
    window.dispatchEvent(new StorageEvent('storage', { key: CART_STORAGE_KEY }))
    expect(listener).toHaveBeenCalledTimes(1)
    expect(cartStore.getSnapshot().lines.map((l) => l.key)).toEqual(['a:7'])
    unsubscribe()
    window.dispatchEvent(new StorageEvent('storage', { key: CART_STORAGE_KEY }))
    expect(listener).toHaveBeenCalledTimes(1)
  })
})
