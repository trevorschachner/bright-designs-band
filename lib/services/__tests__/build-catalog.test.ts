import { beforeAll, describe, expect, it } from 'vitest'
import type { PGlite } from '@electric-sql/pglite'
import { createSearchDb, seed } from './search-db'
import { browseBuildCatalog, getBuildArrangementsByIds, getBuildShowParts, getShowMemberships, searchSite } from '../build-catalog'
import type { SqlRunner } from '../search'

let client: PGlite
let db: SqlRunner

beforeAll(async () => {
  const created = await createSearchDb()
  client = created.client
  db = created.db as unknown as SqlRunner
  await seed(client, {
    shows: [{ id: 5, title: 'Gold Rush' }, { id: 6, title: 'Off the Rails' }],
    arrangements: [
      { id: 1, title: 'El Dorado', showId: 5 },
      { id: 2, title: 'The Ecstasy of Gold', showId: 5, pieces: [{ title: 'The Good, the Bad and the Ugly', composer: 'Ennio Morricone' }] },
      { id: 5, title: 'Standalone Ballad' },
    ],
  })
  await client.query(`update arrangements set scene = 'Opener', duration_seconds = 105 where id = 1`)
  await client.query(`update arrangements set scene = 'Ballad' where id = 5`)
  await client.query(
    `insert into files (file_name, original_name, file_type, file_size, mime_type, url, storage_path, is_public, arrangement_id)
     values ('a.mp3', 'a.mp3', 'audio', 1, 'audio/mpeg', 'https://cdn.example/a.mp3', 'a.mp3', true, 1),
            ('b.mp3', 'b.mp3', 'audio', 1, 'audio/mpeg', 'https://cdn.example/private.mp3', 'b.mp3', false, 2)`
  )
})

describe('build catalog reads', () => {
  it('returns parts in the order asked, with the show, length and public audio only', async () => {
    const [second, first] = await getBuildArrangementsByIds([2, 1, 99, 2], db)
    expect(second).toMatchObject({ id: 2, title: 'The Ecstasy of Gold', showId: 5, showTitle: 'Gold Rush', audioUrl: null })
    expect(first).toMatchObject({ id: 1, scene: 'Opener', durationSeconds: 105 })
    expect(first.audioUrl).toBeTruthy()
    expect(await getBuildArrangementsByIds([], db)).toEqual([])
  })

  it('lists a show’s parts in show order, and knows which part is on which show', async () => {
    const show = await getBuildShowParts(5, db)
    expect(show?.show.title).toBe('Gold Rush')
    expect(show?.parts.map((p) => p.id)).toEqual([1, 2])
    expect(await getBuildShowParts(404, db)).toBeNull()

    const memberships = await getShowMemberships(
      [{ showId: 5, arrangementId: 1 }, { showId: 5, arrangementId: 5 }, { showId: 6, arrangementId: 2 }],
      db
    )
    expect(memberships.get('5:1')).toBe('Gold Rush')
    expect(memberships.has('5:5')).toBe(false)
    expect(memberships.has('6:2')).toBe(false)
  })

  it('browses the whole catalog, narrows by role, and searches by song, source piece and show', async () => {
    const all = await browseBuildCatalog({}, db)
    expect(all.arrangements.map((a) => a.id).sort()).toEqual([1, 2, 5])
    expect((await browseBuildCatalog({ role: 'Ballad' }, db)).arrangements.map((a) => a.id)).toEqual([5])

    expect((await browseBuildCatalog({ q: 'dorado' }, db)).arrangements.map((a) => a.id)).toContain(1)
    expect((await browseBuildCatalog({ q: 'morricone' }, db)).arrangements.map((a) => a.id)).toContain(2)
    const byShow = await browseBuildCatalog({ q: 'gold rush' }, db)
    expect(byShow.shows.map((s) => s.id)).toContain(5)
    const nothing = await browseBuildCatalog({ q: 'zzzzqqqq' }, db)
    expect(nothing.arrangements).toEqual([])
    expect(nothing.shows).toEqual([])
  })

  it('site search returns playable rows, the source piece that matched, shows and suggested collections', async () => {
    const collections = [{ slug: 'western', h1: 'Western marching band shows', keywords: ['gold', 'cowboy'] }] as never
    const byPiece = await searchSite('morricone', { database: db, collections })
    expect(byPiece.arrangements.map((a) => a.id)).toEqual([2])
    expect(byPiece.pieces[0]).toMatchObject({ composer: 'Ennio Morricone', arrangements: [{ slug: 'the-ecstasy-of-gold' }] })

    const gold = await searchSite('gold', { database: db, collections })
    expect(gold.fuzzy).toBe(false)
    expect(gold.shows).toEqual([expect.objectContaining({ id: 5, slug: 'gold-rush', parts: 2 })])
    expect(gold.arrangements.find((a) => a.id === 1)?.audioUrl).toBeTruthy()
    expect(gold.collections).toEqual([{ slug: 'western', title: 'Western marching band shows' }])

    const typo = await searchSite('el dorato', { database: db, collections: [] })
    expect(typo.fuzzy).toBe(true)
    expect(typo.arrangements.map((a) => a.id)).toContain(1)

    expect(await searchSite('   ', { database: db, collections: [] })).toMatchObject({ arrangements: [], shows: [], pieces: [] })
  })
})
