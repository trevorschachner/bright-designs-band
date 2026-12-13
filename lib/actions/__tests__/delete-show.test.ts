import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import { createFakeDb, opsOn, type Op } from './fake-db'

/**
 * deleteShow and the show's parts (issue #126), against a small in-memory
 * database behind the recording fake (./fake-db). The store evaluates the
 * simple `where` conditions the actions write (=, <>, in, is [not] null,
 * joined by `and`) and applies the schema's ON DELETE CASCADEs, so a show
 * delete that forgot a shared part's files would lose them here too.
 */

type Row = Record<string, unknown>
type Store = Record<'shows' | 'arrangements' | 'show_arrangements' | 'files', Row[]>

const state = vi.hoisted(() => ({
  email: 'editor@example.com' as string | null,
  fake: null as unknown as ReturnType<typeof import('./fake-db').createFakeDb>,
  removed: [] as string[],
  failRemoveFor: null as string | null,
}))

vi.mock('@/lib/utils/supabase/server', () => ({
  createClient: async () => ({
    auth: { getUser: async () => ({ data: { user: state.email ? { email: state.email } : null }, error: null }) },
    storage: {
      from: () => ({
        remove: async (paths: string[]) => {
          if (paths.includes(state.failRemoveFor ?? '')) return { data: null, error: { message: 'boom' } }
          state.removed.push(...paths)
          return { data: paths.map((name) => ({ name })), error: null }
        },
      }),
    },
  }),
}))
vi.mock('@/lib/auth/roles', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/lib/auth/roles')>()),
  getUserRole: async (email: string | null | undefined) => (email === 'editor@example.com' ? 'editor' : null),
}))
vi.mock('@/lib/database', () => ({
  db: new Proxy({}, { get: (_t, prop) => (state.fake.db as Record<string | symbol, unknown>)[prop] }),
}))
const invalidateFileOwner = vi.hoisted(() => vi.fn(async (..._args: unknown[]) => { state.fake.events.push('invalidate') }))
vi.mock('@/lib/services/files', () => ({ invalidateFileOwner }))
const invalidateShow = vi.hoisted(() => vi.fn((..._args: unknown[]) => state.fake.events.push('invalidate')))
const invalidateArrangement = vi.hoisted(() => vi.fn((..._args: unknown[]) => state.fake.events.push('invalidate')))
vi.mock('@/lib/services/invalidate', () => ({ invalidateShow, invalidateArrangement }))
vi.mock('@/lib/observability/report-error', () => ({ reportError: vi.fn(async () => {}) }))

import { deleteShow, previewDeleteShow } from '@/lib/actions/shows'

// --- the in-memory store ----------------------------------------------------

const camel = (column: string) => column.replace(/_([a-z])/g, (_m, c: string) => c.toUpperCase())

/** Evaluates `"t"."col" = $1 and "t"."col" is null and ...` against a row. */
function matches(row: Row, where: Op['where']): boolean {
  if (!where) return true
  const params = where.params
  // `and(...)` renders wrapped in parentheses; a single condition does not.
  const sql = where.sql.startsWith('(') ? where.sql.slice(1, -1) : where.sql
  return sql.split(' and ').every((part) => {
    let m = part.match(/^"\w+"\."(\w+)" (=|<>) \$(\d+)$/)
    if (m) {
      const value = row[camel(m[1])]
      const param = params[Number(m[3]) - 1]
      return m[2] === '=' ? value === param : value !== param
    }
    m = part.match(/^"\w+"\."(\w+)" is (not )?null$/)
    if (m) return m[2] ? row[camel(m[1])] != null : row[camel(m[1])] == null
    m = part.match(/^"\w+"\."(\w+)" in \(([^)]*)\)$/)
    if (m) {
      const values = m[2].split(', ').map((p) => params[Number(p.slice(1)) - 1])
      return values.includes(row[camel(m[1])])
    }
    throw new Error(`The test store cannot evaluate: ${part}`)
  })
}

function storeDb(store: Store) {
  const table = (op: Op) => store[op.table as keyof Store] ?? []
  return (op: Op): Row[] => {
    const rows = table(op).filter((row) => matches(row, op.where))
    if (op.kind === 'select') {
      // show_arrangements is read joined to arrangements (the part's id and slug).
      if (op.table === 'show_arrangements') {
        return rows.map((link) => ({
          ...link,
          id: link.arrangementId,
          slug: store.arrangements.find((a) => a.id === link.arrangementId)?.slug,
        }))
      }
      return rows
    }
    if (op.kind === 'update') {
      for (const row of rows) Object.assign(row, op.set)
      return rows
    }
    if (op.kind === 'delete') {
      store[op.table as keyof Store] = table(op).filter((row) => !rows.includes(row))
      // ON DELETE CASCADE, as in lib/database/schema.ts.
      const ids = rows.map((row) => row.id)
      if (op.table === 'shows') {
        store.show_arrangements = store.show_arrangements.filter((l) => !ids.includes(l.showId))
        store.files = store.files.filter((f) => !ids.includes(f.showId))
      }
      if (op.table === 'arrangements') {
        store.show_arrangements = store.show_arrangements.filter((l) => !ids.includes(l.arrangementId))
        store.files = store.files.filter((f) => !ids.includes(f.arrangementId))
      }
      return rows
    }
    return []
  }
}

const show = (id: number, slug: string) => ({ id, slug, thumbnailUrl: null, graphicUrl: null })
const part = (id: number, slug: string) => ({ id, slug })
const link = (showId: number, arrangementId: number, orderIndex = 1) => ({ showId, arrangementId, orderIndex })
const file = (id: number, showId: number | null, arrangementId: number | null) => ({
  id,
  showId,
  arrangementId,
  fileType: 'image',
  storagePath: `obj/${id}.png`,
  url: `https://cdn.example/${id}.png`,
})

let store: Store
function use(seed: Store) {
  store = seed
  state.fake = createFakeDb(storeDb(store))
  return state.fake
}

const ids = (rows: Row[]) => rows.map((row) => row.id).sort()

let consoleError: ReturnType<typeof vi.spyOn>
afterEach(() => consoleError.mockRestore())

beforeEach(() => {
  consoleError = vi.spyOn(console, 'error').mockImplementation(() => {})
  state.email = 'editor@example.com'
  state.removed = []
  state.failRemoveFor = null
  vi.stubEnv('NEXT_PUBLIC_SUPABASE_URL', 'https://project.supabase.co')
  vi.stubGlobal('fetch', vi.fn(async () => new Response(null, { status: 404 })))
  invalidateFileOwner.mockClear()
  invalidateShow.mockClear()
  invalidateArrangement.mockClear()
})

// --- the tests ---------------------------------------------------------------

describe('deleteShow with parts only on this show', () => {
  const seed = (): Store => ({
    shows: [show(7, 'neon')],
    arrangements: [part(1, 'neon-opener'), part(2, 'neon-ballad')],
    show_arrangements: [link(7, 1, 1), link(7, 2, 2)],
    // 10: show-level; 11, 12: part files (uploads carry showId too); 13: a part file without showId.
    files: [file(10, 7, null), file(11, 7, 1), file(12, 7, 2), file(13, null, 2)],
  })

  it('deletes both parts and every file, objects included', async () => {
    const fake = use(seed())
    expect(await deleteShow(7)).toEqual({ ok: true, data: { id: 7 } })
    expect(store.shows).toEqual([])
    expect(store.arrangements).toEqual([])
    expect(store.show_arrangements).toEqual([])
    expect(store.files).toEqual([])
    // Each file went through the confirmed removal (object, then row), not a cascade.
    expect(state.removed.sort()).toEqual(['files/obj/10.png', 'files/obj/11.png', 'files/obj/12.png', 'files/obj/13.png'])
    expect(opsOn(fake.ops, 'files', 'delete')).toHaveLength(4)
  })

  it('deletes the parts and the show in one transaction, then invalidates the show and each part', async () => {
    const fake = use(seed())
    await deleteShow(7)
    const [partsDelete] = opsOn(fake.ops, 'arrangements', 'delete')
    const [showDelete] = opsOn(fake.ops, 'shows', 'delete')
    expect(partsDelete.inTransaction).toBe(true)
    expect(showDelete.inTransaction).toBe(true)
    const begin = fake.events.lastIndexOf('begin')
    expect(fake.events.indexOf('delete:arrangements')).toBeGreaterThan(begin)
    expect(fake.events.indexOf('delete:shows')).toBeLessThan(fake.events.lastIndexOf('commit'))

    expect(invalidateShow).toHaveBeenCalledWith(7, 'neon')
    expect(invalidateArrangement).toHaveBeenCalledWith(1, 'neon-opener', 'neon')
    expect(invalidateArrangement).toHaveBeenCalledWith(2, 'neon-ballad', 'neon')
    expect(fake.events.indexOf('invalidate')).toBeGreaterThan(fake.events.lastIndexOf('commit'))
  })

  it('previewDeleteShow counts the parts that would go with it', async () => {
    use(seed())
    expect(await previewDeleteShow(7)).toEqual({ ok: true, data: { partsDeleted: 2, partsKept: 0 } })
    expect(store.arrangements).toHaveLength(2)
  })
})

describe('deleteShow with a part shared with another show', () => {
  const seed = (): Store => ({
    shows: [show(7, 'neon'), show(8, 'aurora')],
    arrangements: [part(1, 'neon-opener'), part(3, 'shared-closer')],
    show_arrangements: [link(7, 1, 1), link(7, 3, 2), link(8, 3, 1)],
    // 10: show-level; 11: sole part's; 14: shared part's, uploaded under show 7; 15: shared part's, under show 8.
    files: [file(10, 7, null), file(11, 7, 1), file(14, 7, 3), file(15, 8, 3)],
  })

  it('keeps the shared part and its files, still linked to the other show', async () => {
    use(seed())
    expect(await deleteShow(7)).toEqual({ ok: true, data: { id: 7 } })
    expect(ids(store.shows)).toEqual([8])
    expect(ids(store.arrangements)).toEqual([3])
    expect(store.show_arrangements).toEqual([link(8, 3, 1)])
    // The shared part's file uploaded under show 7 survives the show's cascade.
    expect(ids(store.files)).toEqual([14, 15])
    expect(store.files.find((f) => f.id === 14)).toMatchObject({ arrangementId: 3, showId: null })
    expect(state.removed.sort()).toEqual(['files/obj/10.png', 'files/obj/11.png'])
  })

  it('invalidates the deleted part and the kept one (its page lists its shows)', async () => {
    use(seed())
    await deleteShow(7)
    expect(invalidateShow).toHaveBeenCalledWith(7, 'neon')
    expect(invalidateArrangement).toHaveBeenCalledWith(1, 'neon-opener', 'neon')
    expect(invalidateArrangement).toHaveBeenCalledWith(3, 'shared-closer', null)
  })

  it('previewDeleteShow counts deleted and kept parts', async () => {
    use(seed())
    expect(await previewDeleteShow(7)).toEqual({ ok: true, data: { partsDeleted: 1, partsKept: 1 } })
  })
})

describe('deleteShow failures', () => {
  it('a Storage failure on a part file aborts: show and parts kept, removed files invalidated', async () => {
    use({
      shows: [show(7, 'neon')],
      arrangements: [part(1, 'neon-opener')],
      show_arrangements: [link(7, 1)],
      files: [file(10, 7, null), file(11, 7, 1)],
    })
    state.failRemoveFor = 'files/obj/11.png'
    expect(await deleteShow(7)).toEqual({ ok: false, error: 'failed' })
    expect(ids(store.shows)).toEqual([7])
    expect(ids(store.arrangements)).toEqual([1])
    expect(ids(store.files)).toEqual([11])
    // File 10 (show-level) is gone, a public change: the show is invalidated despite `failed`.
    expect(invalidateFileOwner).toHaveBeenCalledWith({ showId: 7 })
  })

  it('a part linked to another show after the files were removed: conflict, nothing deleted', async () => {
    const seeded: Store = {
      shows: [show(7, 'neon'), show(8, 'aurora')],
      arrangements: [part(1, 'neon-opener')],
      show_arrangements: [link(7, 1)],
      files: [],
    }
    use(seeded)
    const respond = storeDb(store)
    // Inside the transaction, part 1 has gained a second show.
    state.fake = createFakeDb((op) => {
      if (op.inTransaction && op.kind === 'select' && op.table === 'show_arrangements' && op.where?.sql.includes('<>')) {
        return [{ arrangementId: 1 }]
      }
      return respond(op)
    })
    expect(await deleteShow(7)).toMatchObject({ ok: false, error: 'conflict' })
    expect(ids(store.shows)).toEqual([7, 8])
    expect(ids(store.arrangements)).toEqual([1])
    expect(state.fake.events.at(-1)).toBe('rollback')
  })

  it('not_found for an unknown show, before any Storage call', async () => {
    use({ shows: [], arrangements: [], show_arrangements: [], files: [] })
    expect(await deleteShow(9)).toEqual({ ok: false, error: 'not_found' })
    expect(await previewDeleteShow(9)).toEqual({ ok: false, error: 'not_found' })
    expect(state.removed).toEqual([])
  })
})
