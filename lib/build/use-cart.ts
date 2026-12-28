'use client'

import { useSyncExternalStore } from 'react'
import { trackClientEvent } from '@/lib/observability/track'
import type { BuildPlan, ChangeRequest, NewCustomBrief } from '@/lib/validation/show-requests'
import {
  addArrangement,
  addCustom,
  addShow,
  cartStore,
  moveLine,
  refreshLines,
  removeLine,
  removeShow,
  setChanges,
  setPlan,
  updateCustom,
  type CartState,
} from './cart'
import type { BuildArrangement } from './types'

/**
 * The cart for React. `useCart()` re-renders when the cart changes in this
 * tab or another one; `cart` is the empty cart on the server and on the first
 * client render, so nothing that depends on it mismatches during hydration.
 *
 * `cartActions` are stable module-level functions: components that only add
 * to the cart can call them without subscribing.
 */
export function useCart(): CartState {
  return useSyncExternalStore(cartStore.subscribe, cartStore.getSnapshot, cartStore.getServerSnapshot)
}

export const cartActions = {
  addArrangement(arrangement: BuildArrangement, source: string) {
    const before = cartStore.getSnapshot()
    const after = cartStore.update((cart) => addArrangement(cart, arrangement))
    if (after !== before) trackClientEvent('build.line_added', { kind: 'arrangement', source, lines: after.lines.length })
    return after !== before
  },
  addShow(show: { id: number; title: string }, parts: BuildArrangement[], source: string) {
    const before = cartStore.getSnapshot()
    const after = cartStore.update((cart) => addShow(cart, show, parts))
    if (after !== before) trackClientEvent('build.line_added', { kind: 'show', source, lines: after.lines.length })
    return after.lines.length - before.lines.length
  },
  addCustom(brief: NewCustomBrief, source: string) {
    const before = cartStore.getSnapshot()
    const after = cartStore.update((cart) => addCustom(cart, brief))
    if (after !== before) trackClientEvent('build.line_added', { kind: 'new_custom', source, lines: after.lines.length })
    return after !== before
  },
  remove: (key: string) => void cartStore.update((cart) => removeLine(cart, key)),
  removeShow: (showId: number) => void cartStore.update((cart) => removeShow(cart, showId)),
  move: (from: number, to: number) => void cartStore.update((cart) => moveLine(cart, from, to)),
  setChanges: (key: string, changes: ChangeRequest[]) => void cartStore.update((cart) => setChanges(cart, key, changes)),
  updateCustom: (key: string, brief: NewCustomBrief) => void cartStore.update((cart) => updateCustom(cart, key, brief)),
  setPlan: (patch: Partial<BuildPlan>) => void cartStore.update((cart) => setPlan(cart, patch)),
  refresh: (fresh: BuildArrangement[]) => void cartStore.update((cart) => refreshLines(cart, fresh)),
  setDraftToken: (draftToken: string | null) => void cartStore.update((cart) => ({ ...cart, draftToken })),
  replace: (cart: CartState) => void cartStore.replace(cart),
  clear: () => void cartStore.clear(),
}
