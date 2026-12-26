import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { PGlite } from '@electric-sql/pglite'
import { drizzle } from 'drizzle-orm/pglite'
import * as schema from '@/lib/database/schema'
import { readMigration } from '@/lib/services/__tests__/search-db'
import { createScoresDb, VIEWS_MIGRATION, VIEWS_ROLLBACK } from './scores-db'

/** The daily cap (#99): 15 distinct scores a day per email and per browser, on a real Postgres. */

const state = vi.hoisted(() => ({ db: null as unknown }))
vi.mock('@/lib/database', () => ({
  db: new Proxy({}, { get: (_t, prop) => (state.db as Record<string | symbol, unknown>)[prop] }),
}))

import { checkScoreView, claimScoreView, recordEmailFailure, releaseScoreView, scoresOpened, scoresOpenedOn } from '../daily-cap'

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
    expect(await open(16)).toEqual({ allowed: false, emailAttempt: 1 })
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
    expect(await open(16)).toEqual({ allowed: false, emailAttempt: 1 })
    expect(await open(17)).toEqual({ allowed: false, emailAttempt: null })
    const tomorrow = new Date('2026-12-27T17:00:00Z')
    await openFifteen(dana, tomorrow)
    expect(await open(16, dana, tomorrow)).toEqual({ allowed: false, emailAttempt: 1 })
  })

  it('stays at 15 when 20 scores are opened at once', async () => {
    const results = await Promise.all(Array.from({ length: 20 }, (_, i) => open(i + 1)))
    expect(results.filter((r) => r.allowed)).toHaveLength(15)
    expect(results.filter((r) => !r.allowed && r.emailAttempt)).toHaveLength(1)
  })
})

describe('the locks behind the cap', () => {
  // pglite runs one transaction at a time, so a race cannot show a missing
  // lock here. This holds the order the guarantee rests on instead.
  it.each([
    ['claimScoreView', claimScoreView],
    ['checkScoreView', checkScoreView],
  ])('%s locks the email, then the browser, before it counts, in one transaction', async (_name, decide) => {
    const log: string[] = []
    const db = drizzle(client, {
      schema,
      logger: {
        logQuery: (query, params) => {
          if (query.includes('pg_advisory_xact_lock')) log.push(`lock ${params[0]}`)
          else if (/^select .*from "perusal_score_views"/.test(query)) log.push('count')
        },
      },
    })
    state.db = {
      transaction: async (run: Parameters<typeof db.transaction>[0]) => {
        log.push('begin')
        const result = await db.transaction(run)
        log.push('commit')
        return result
      },
    }
    await decide(dana, 1, NOON)
    expect(log).toEqual(['begin', 'lock score-email:dana@school.example', 'lock score-browser:browser-1', 'count', 'commit'])
  })
})

describe('recordEmailFailure', () => {
  it('allows two retries in the day, one per recorded failure', async () => {
    await openFifteen()
    const attempts = []
    for (let i = 0; i < 6; i++) {
      const refused = await open(16)
      attempts.push(!refused.allowed && refused.emailAttempt)
      // While an attempt is still running, nobody else starts one.
      expect(await open(16)).toEqual({ allowed: false, emailAttempt: null })
      await recordEmailFailure(dana.email, NOON)
    }
    expect(attempts).toEqual([1, 2, 3, null, null, null])
  })
})

describe('checkScoreView', () => {
  it('answers like claimScoreView without using up a score', async () => {
    for (let i = 0; i < 20; i++) expect((await checkScoreView(dana, 1, NOON)).allowed).toBe(true)
    await openFifteen()
    expect(await checkScoreView(dana, 16, NOON)).toEqual({ allowed: false, emailAttempt: 1 })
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
