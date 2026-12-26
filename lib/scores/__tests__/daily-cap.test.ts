import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { PGlite } from '@electric-sql/pglite'
import { readMigration } from '@/lib/services/__tests__/search-db'
import { createScoresDb, VIEWS_MIGRATION, VIEWS_ROLLBACK } from './scores-db'

/** The daily cap (#99): 15 distinct scores a day per email and per browser, on a real Postgres. */

const state = vi.hoisted(() => ({ db: null as unknown }))
vi.mock('@/lib/database', () => ({
  db: new Proxy({}, { get: (_t, prop) => (state.db as Record<string | symbol, unknown>)[prop] }),
}))

import { checkScoreView, claimScoreView, releaseScoreView, scoresOpened, scoresOpenedOn } from '../daily-cap'

const NOON = new Date('2026-12-26T17:00:00Z')
const dana = { email: 'dana@school.example', browserId: 'browser-1' }

let client: PGlite
beforeEach(async () => {
  const created = await createScoresDb()
  client = created.client
  state.db = created.db
})

const open = (arrangementId: number, viewer = dana, now = NOON) => claimScoreView(viewer, arrangementId, now)
const openFifteen = async (viewer = dana, now = NOON) => {
  for (let id = 1; id <= 15; id++) expect(await open(id, viewer, now)).toEqual({ allowed: true, isNew: true })
}

describe('claimScoreView', () => {
  it('allows the 15th score of the day and refuses the 16th', async () => {
    await openFifteen()
    expect(await open(16)).toEqual({ allowed: false, firstHitToday: true })
  })

  it('lets a score already opened today be opened again, even at the cap', async () => {
    await openFifteen()
    expect(await open(3)).toEqual({ allowed: true, isNew: false })
    expect((await open(16)).allowed).toBe(false)
  })

  it('counts an email across browsers', async () => {
    await openFifteen()
    expect((await open(16, { ...dana, browserId: 'browser-2' })).allowed).toBe(false)
    expect((await open(3, { ...dana, browserId: 'browser-2' })).allowed).toBe(true)
  })

  it('counts a browser across emails', async () => {
    await openFifteen()
    expect((await open(16, { ...dana, email: 'second@school.example' })).allowed).toBe(false)
  })

  it('does not count one visitor against another', async () => {
    await openFifteen()
    expect((await open(16, { email: 'lee@other.example', browserId: 'browser-9' })).allowed).toBe(true)
  })

  it('starts again at midnight Eastern, not midnight UTC', async () => {
    const lateEvening = new Date('2026-12-27T04:59:00Z') // 11:59 pm on the 26th in New York
    await openFifteen(dana, NOON)
    expect((await open(16, dana, lateEvening)).allowed).toBe(false)
    expect((await open(16, dana, new Date('2026-12-27T05:00:00Z'))).allowed).toBe(true)
  })

  it('reports the first refusal of the day once per person', async () => {
    await openFifteen()
    expect(await open(16)).toEqual({ allowed: false, firstHitToday: true })
    expect(await open(17)).toEqual({ allowed: false, firstHitToday: false })
    const tomorrow = new Date('2026-12-27T17:00:00Z')
    await openFifteen(dana, tomorrow)
    expect(await open(16, dana, tomorrow)).toEqual({ allowed: false, firstHitToday: true })
  })

  it('stays at 15 when 20 scores are opened at once', async () => {
    const results = await Promise.all(Array.from({ length: 20 }, (_, i) => open(i + 1)))
    expect(results.filter((r) => r.allowed)).toHaveLength(15)
    expect(results.filter((r) => !r.allowed && r.firstHitToday)).toHaveLength(1)
  })
})

describe('checkScoreView', () => {
  it('answers like claimScoreView without using up a score', async () => {
    for (let i = 0; i < 20; i++) expect((await checkScoreView(dana, 1, NOON)).allowed).toBe(true)
    await openFifteen()
    expect(await checkScoreView(dana, 16, NOON)).toEqual({ allowed: false, firstHitToday: true })
    expect((await checkScoreView(dana, 3, NOON)).allowed).toBe(true)
  })
})

describe('releaseScoreView', () => {
  it('gives the score back', async () => {
    await openFifteen()
    await releaseScoreView(dana, 15, NOON)
    expect((await open(16)).allowed).toBe(true)
  })
})

describe('scoresOpened', () => {
  it('lists what a visitor opened today by email or browser, and ever by email', async () => {
    await open(2, dana, new Date('2026-12-25T17:00:00Z'))
    await open(2)
    await open(1, { ...dana, browserId: 'browser-2' })
    await open(4, { ...dana, email: 'second@school.example' })
    expect((await scoresOpenedOn(dana, NOON)).map((s) => s.title).sort()).toEqual(['Part 1', 'Part 2', 'Part 4'])
    expect(await scoresOpened(dana.email)).toEqual([
      { title: 'Part 2', showTitle: 'Starlight' },
      { title: 'Part 1', showTitle: 'Starlight' },
    ])
  })
})

describe('migration', () => {
  it('rolls back and applies twice, and shuts PostgREST out', async () => {
    await client.exec(readMigration(VIEWS_ROLLBACK))
    await client.exec(readMigration(VIEWS_MIGRATION))
    await client.exec(readMigration(VIEWS_MIGRATION))
    const { rows } = await client.query(
      `select relname, relrowsecurity from pg_class where relname in ('perusal_score_views', 'perusal_score_cap_hits') order by relname`
    )
    expect(rows).toEqual([
      { relname: 'perusal_score_cap_hits', relrowsecurity: true },
      { relname: 'perusal_score_views', relrowsecurity: true },
    ])
  })
})
