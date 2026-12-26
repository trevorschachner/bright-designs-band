import { beforeAll, describe, expect, it, vi } from 'vitest'

import { createScoresDb } from '@/lib/scores/__tests__/scores-db'
import { getPerusalScoreKinds } from '@/lib/services/arrangements'

const state = vi.hoisted(() => ({ db: null as any, cacheTags: [] as string[] }))
vi.mock('next/cache', () => ({
  unstable_cache: (fn: (...a: unknown[]) => unknown, _key: string[], opts: { tags: string[] }) => {
    state.cacheTags = opts.tags
    return fn
  },
}))
vi.mock('@/lib/database', () => ({
  isDatabaseConfigured: () => true,
  get db() {
    return state.db
  },
}))

/** A score file on a part, put in its Perusal score slot. */
async function score(client: any, arrangementId: number, over: { name?: string; size?: number; isPublic?: boolean; url?: string } = {}) {
  const { rows } = await client.query(
    `insert into files (file_name, original_name, file_type, file_size, mime_type, url, storage_path, arrangement_id, is_public)
     values ($1, $1, 'score', $2, 'application/pdf', $3, 'scores/x.pdf', $4, $5) returning id`,
    [over.name ?? `part-${arrangementId}.pdf`, over.size ?? 1000 + arrangementId, over.url ?? '/api/files/1/download', arrangementId, over.isPublic ?? false],
  )
  await client.query('update arrangements set perusal_score_file_id = $1 where id = $2', [rows[0].id, arrangementId])
}

beforeAll(async () => {
  const { client, db } = await createScoresDb()
  state.db = db
  await score(client, 1)
  await score(client, 2, { isPublic: true })
  await score(client, 3, { url: 'https://cdn.example/score.pdf' })
  // One combined PDF uploaded to each of two parts.
  await score(client, 4, { name: 'Whole Show.pdf', size: 500 })
  await score(client, 5, { name: 'Whole Show.pdf', size: 500 })
}, 60_000)

describe('getPerusalScoreKinds', () => {
  it('names only the parts whose private score can be served', async () => {
    expect(await getPerusalScoreKinds([1, 2, 3, 6])).toEqual({ 1: 'part' })
  })
  it('calls the same PDF on several of the asked parts the full show score', async () => {
    expect(await getPerusalScoreKinds([1, 4, 5])).toEqual({ 1: 'part', 4: 'full-show', 5: 'full-show' })
    expect(await getPerusalScoreKinds([4])).toEqual({ 4: 'part' })
  })
  it('asks nothing for no parts', async () => {
    expect(await getPerusalScoreKinds([])).toEqual({})
  })
  it('expires with any show or arrangement write', () => {
    expect(state.cacheTags).toEqual(expect.arrayContaining(['arrangements', 'shows']))
  })
})
