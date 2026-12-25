import { z } from 'zod'
import { ARRANGEMENT_SCENES } from '@/lib/validation/enums'
import {
  EMPTY_BAND_SIZE,
  MAX_LINES,
  changeSchema,
  planSchema,
  type BuildPlan,
  type ChangeRequest,
  type LineInput,
  type NewCustomBrief,
} from '@/lib/validation/show-requests'
import { buildSeason } from './season'
import type { BuildArrangement } from './types'

/**
 * The show a director is building, kept in this browser (#84).
 *
 * One versioned `localStorage` entry, validated with zod every time it is
 * read: an entry from an older version, or one that no longer parses, is
 * treated as an empty cart rather than trusted. The pure functions below
 * change a cart; the store at the bottom reads and writes it and tells
 * subscribers, including other tabs (the `storage` event). React reads it
 * through `useCart` (./use-cart.ts).
 *
 * A line is either a catalog arrangement (a snapshot for display: the server
 * re-reads the real title, show and length on submit) or a new custom piece.
 * A whole show is not a line: "Use this whole show" adds each part as its own
 * line and marks it `fromShowId`.
 */

export const CART_VERSION = 1
export const CART_STORAGE_KEY = 'bright-designs.build'

const text = (max: number) => z.string().max(max)

const arrangementLineSchema = z.object({
  kind: z.literal('arrangement'),
  /** `a:<arrangementId>`: namespaced, so an arrangement and a show with the same id never collide. */
  key: z.string().regex(/^a:\d+$/),
  arrangementId: z.number().int().positive(),
  slug: text(300),
  title: text(500),
  scene: z.enum(ARRANGEMENT_SCENES).nullable(),
  durationSeconds: z.number().int().nonnegative().nullable(),
  composer: text(500).nullable(),
  audioUrl: text(2000).nullable(),
  /** The show the arrangement was written for, for the "from <show>" label. */
  showTitle: text(500).nullable(),
  /** Set when it came in through "Use this whole show". */
  fromShowId: z.number().int().positive().nullable(),
  changes: z.array(changeSchema).max(20),
  /** The catalog no longer has it (found when /build refreshes the lines). */
  unavailable: z.boolean(),
})

const customLineSchema = z.object({
  kind: z.literal('new_custom'),
  key: z.string().regex(/^c:[\w-]+$/),
  songTitle: text(200),
  artist: text(200),
  link: text(500),
  notes: text(2000),
  role: z.enum(ARRANGEMENT_SCENES).nullable(),
})

const lineSchema = z.discriminatedUnion('kind', [arrangementLineSchema, customLineSchema])

export const cartSchema = z.object({
  version: z.literal(CART_VERSION),
  lines: z.array(lineSchema).max(MAX_LINES),
  plan: planSchema,
  /** The saved draft this cart came from or was saved to (`/my-show/<token>`). */
  draftToken: z.string().nullable(),
})

export type ArrangementLine = z.infer<typeof arrangementLineSchema>
export type CustomLine = z.infer<typeof customLineSchema>
export type CartLine = z.infer<typeof lineSchema>
export type CartState = z.infer<typeof cartSchema>

export function emptyPlan(now: Date = new Date()): BuildPlan {
  return {
    name: '',
    email: '',
    directorRole: '',
    school: '',
    season: buildSeason(now),
    bandSize: { ...EMPTY_BAND_SIZE },
    level: null,
    services: [],
    targetRuntime: '',
    deadline: '',
    notes: '',
  }
}

export function emptyCart(now: Date = new Date()): CartState {
  return { version: CART_VERSION, lines: [], plan: emptyPlan(now), draftToken: null }
}

// ---------------------------------------------------------------------------
// Pure changes
// ---------------------------------------------------------------------------

export const arrangementKey = (arrangementId: number) => `a:${arrangementId}`

export const isFull = (cart: CartState) => cart.lines.length >= MAX_LINES

export const hasArrangement = (cart: CartState, arrangementId: number) =>
  cart.lines.some((line) => line.kind === 'arrangement' && line.arrangementId === arrangementId)

function toLine(a: BuildArrangement, fromShowId: number | null): ArrangementLine {
  return {
    kind: 'arrangement',
    key: arrangementKey(a.id),
    arrangementId: a.id,
    slug: a.slug,
    title: a.title,
    scene: a.scene,
    durationSeconds: a.durationSeconds,
    composer: a.composer,
    audioUrl: a.audioUrl,
    showTitle: a.showTitle,
    fromShowId,
    changes: [],
    unavailable: false,
  }
}

/** Adds one arrangement to the end. A second add of the same one, or an add to a full cart, changes nothing. */
export function addArrangement(cart: CartState, arrangement: BuildArrangement): CartState {
  if (hasArrangement(cart, arrangement.id) || isFull(cart)) return cart
  return { ...cart, lines: [...cart.lines, toLine(arrangement, null)] }
}

/**
 * "Use this whole show": each part as its own line, in show order, marked
 * with the show it came from. Parts already in the build stay where they are.
 */
export function addShow(cart: CartState, show: { id: number; title: string }, parts: BuildArrangement[]): CartState {
  const lines = [...cart.lines]
  for (const part of parts) {
    if (lines.length >= MAX_LINES) break
    if (lines.some((line) => line.kind === 'arrangement' && line.arrangementId === part.id)) continue
    lines.push(toLine({ ...part, showTitle: show.title }, show.id))
  }
  return lines.length === cart.lines.length ? cart : { ...cart, lines }
}

export function addCustom(cart: CartState, brief: NewCustomBrief, key: string = `c:${randomId()}`): CartState {
  if (isFull(cart)) return cart
  return { ...cart, lines: [...cart.lines, { kind: 'new_custom', key, ...brief }] }
}

export function removeLine(cart: CartState, key: string): CartState {
  const lines = cart.lines.filter((line) => line.key !== key)
  return lines.length === cart.lines.length ? cart : { ...cart, lines }
}

/** Removes the parts that came in with one show. An arrangement whose own id equals `showId` is untouched. */
export function removeShow(cart: CartState, showId: number): CartState {
  const lines = cart.lines.filter((line) => !(line.kind === 'arrangement' && line.fromShowId === showId))
  return lines.length === cart.lines.length ? cart : { ...cart, lines }
}

export function moveLine(cart: CartState, from: number, to: number): CartState {
  const last = cart.lines.length - 1
  if (from === to || from < 0 || to < 0 || from > last || to > last) return cart
  const lines = [...cart.lines]
  const [moved] = lines.splice(from, 1)
  lines.splice(to, 0, moved)
  return { ...cart, lines }
}

export function setChanges(cart: CartState, key: string, changes: ChangeRequest[]): CartState {
  return {
    ...cart,
    lines: cart.lines.map((line) => (line.key === key && line.kind === 'arrangement' ? { ...line, changes } : line)),
  }
}

export function updateCustom(cart: CartState, key: string, brief: NewCustomBrief): CartState {
  return {
    ...cart,
    lines: cart.lines.map((line) => (line.key === key && line.kind === 'new_custom' ? { ...line, ...brief } : line)),
  }
}

export function setPlan(cart: CartState, patch: Partial<BuildPlan>): CartState {
  return { ...cart, plan: { ...cart.plan, ...patch } }
}

/**
 * Brings each arrangement line up to date with the catalog (a retitled part,
 * new audio) and marks the ones the catalog no longer has. `fresh` is the
 * catalog's answer for every arrangement id in the cart.
 */
export function refreshLines(cart: CartState, fresh: BuildArrangement[]): CartState {
  const byId = new Map(fresh.map((a) => [a.id, a]))
  let changed = false
  const lines = cart.lines.map((line) => {
    if (line.kind !== 'arrangement') return line
    const now = byId.get(line.arrangementId)
    const next: ArrangementLine = now
      ? {
          ...line,
          slug: now.slug,
          title: now.title,
          scene: now.scene,
          durationSeconds: now.durationSeconds,
          composer: now.composer,
          audioUrl: now.audioUrl,
          // A whole-show line keeps the show it was added from.
          showTitle: line.fromShowId ? line.showTitle : now.showTitle,
          unavailable: false,
        }
      : { ...line, unavailable: true }
    if (JSON.stringify(next) !== JSON.stringify(line)) changed = true
    return next
  })
  return changed ? { ...cart, lines } : cart
}

/** The lines as the submit action takes them: ids and the director's own words, no snapshots. */
export function toLineInputs(cart: CartState): LineInput[] {
  return cart.lines.map((line) =>
    line.kind === 'arrangement'
      ? { kind: 'arrangement', arrangementId: line.arrangementId, fromShowId: line.fromShowId, changes: line.changes }
      : {
          kind: 'new_custom',
          songTitle: line.songTitle,
          artist: line.artist,
          link: line.link,
          notes: line.notes,
          role: line.role,
        }
  )
}

function randomId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') return crypto.randomUUID()
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`
}

// ---------------------------------------------------------------------------
// The store
// ---------------------------------------------------------------------------

/** A stored entry → a cart. Anything that is not a current, valid cart is an empty one. */
export function parseCart(raw: string | null, now: Date = new Date()): CartState {
  if (!raw) return emptyCart(now)
  try {
    const parsed = cartSchema.safeParse(JSON.parse(raw))
    return parsed.success ? parsed.data : emptyCart(now)
  } catch {
    return emptyCart(now)
  }
}

type Listener = () => void

const listeners = new Set<Listener>()
// The last entry read and the cart parsed from it, so getSnapshot returns the
// same object until the entry changes (useSyncExternalStore requires that).
let cached: { raw: string | null; cart: CartState } | null = null
// One empty cart for the server render and the first client render.
const SERVER_CART = emptyCart()

function storage(): Storage | null {
  try {
    return typeof window === 'undefined' ? null : window.localStorage
  } catch {
    // Storage blocked (private mode, a strict policy): the cart lives in memory for this page.
    return null
  }
}

function readRaw(): string | null {
  try {
    return storage()?.getItem(CART_STORAGE_KEY) ?? null
  } catch {
    return null
  }
}

function getSnapshot(): CartState {
  const store = storage()
  if (!store) return cached?.cart ?? SERVER_CART
  const raw = readRaw()
  if (!cached || cached.raw !== raw) cached = { raw, cart: parseCart(raw) }
  return cached.cart
}

function onStorage(event: StorageEvent) {
  if (event.key === null || event.key === CART_STORAGE_KEY) for (const listener of listeners) listener()
}

function subscribe(listener: Listener): () => void {
  listeners.add(listener)
  if (listeners.size === 1 && typeof window !== 'undefined') window.addEventListener('storage', onStorage)
  return () => {
    listeners.delete(listener)
    if (listeners.size === 0 && typeof window !== 'undefined') window.removeEventListener('storage', onStorage)
  }
}

/** Applies a pure change, saves the result and notifies this tab (other tabs hear the `storage` event). */
function update(change: (cart: CartState) => CartState): CartState {
  const current = getSnapshot()
  const next = change(current)
  if (next === current) return current
  const raw = JSON.stringify(next)
  try {
    storage()?.setItem(CART_STORAGE_KEY, raw)
    cached = { raw: readRaw(), cart: next }
  } catch {
    // Quota or blocked storage: keep it for this page at least.
    cached = { raw: readRaw(), cart: next }
  }
  for (const listener of listeners) listener()
  return next
}

export const cartStore = {
  subscribe,
  getSnapshot,
  getServerSnapshot: (): CartState => SERVER_CART,
  update,
  /** Empties the cart (after a build is sent). */
  clear: () => update(() => emptyCart()),
  /** Replaces the cart (when a saved draft is opened for editing). */
  replace: (cart: CartState) => update(() => cart),
}

/** Test seam: forget the cached read. */
export function resetCartCacheForTests(): void {
  cached = null
}
