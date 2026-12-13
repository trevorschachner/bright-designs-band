import { describe, it, expect } from 'vitest'
import { deleteShowDetail } from '../delete-show-detail'

describe('deleteShowDetail (the show delete confirm text)', () => {
  it('says nothing extra for a show without parts', () => {
    expect(deleteShowDetail({ ok: true, data: { partsDeleted: 0, partsKept: 0 } })).toBeNull()
  })

  it('counts the parts deleted with the show', () => {
    expect(deleteShowDetail({ ok: true, data: { partsDeleted: 2, partsKept: 0 } })).toBe(
      'This also deletes its 2 parts, with their audio, scores and other files.'
    )
    expect(deleteShowDetail({ ok: true, data: { partsDeleted: 1, partsKept: 0 } })).toBe(
      'This also deletes its 1 part, with its audio, scores and other files.'
    )
  })

  it('names the shared parts that stay', () => {
    expect(deleteShowDetail({ ok: true, data: { partsDeleted: 1, partsKept: 2 } })).toBe(
      'This also deletes its 1 part, with its audio, scores and other files. 2 parts are also on another show and will stay.'
    )
    expect(deleteShowDetail({ ok: true, data: { partsDeleted: 0, partsKept: 1 } })).toBe(
      'No parts will be deleted: its 1 part is also on another show and will stay.'
    )
  })

  it('warns when the count could not be loaded', () => {
    expect(deleteShowDetail({ ok: false, error: 'failed' })).toBe(
      "Couldn't count this show's parts. Parts that are only on this show will be deleted with it."
    )
  })
})
