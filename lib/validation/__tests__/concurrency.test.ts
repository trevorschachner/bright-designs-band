import { describe, expect, it } from 'vitest'
import { concurrencyStamp, rowId } from '../concurrency'

describe('concurrencyStamp', () => {
  it('accepts what the app actually sends: Date#toISOString()', () => {
    expect(concurrencyStamp.safeParse(new Date('2026-08-23T12:34:56.789Z').toISOString()).success).toBe(true)
    expect(concurrencyStamp.safeParse('2026-08-23T12:34:56Z').success).toBe(true)
  })

  it('accepts a +HH:MM offset', () => {
    expect(concurrencyStamp.safeParse('2026-08-23T12:34:56+02:00').success).toBe(true)
    expect(concurrencyStamp.safeParse('2026-08-23T12:34:56.123-05:00').success).toBe(true)
  })

  // Under zod v3 both of these passed. zod v4 requires seconds and a colon in
  // the offset. No caller produces either form; this pins the narrowing so a
  // future change to it is deliberate.
  it('rejects a stamp without seconds or with a colon-less offset (zod v4)', () => {
    expect(concurrencyStamp.safeParse('2026-08-23T12:34Z').success).toBe(false)
    expect(concurrencyStamp.safeParse('2026-08-23T12:34:56+0200').success).toBe(false)
  })

  it('rejects anything else with the fixed message', () => {
    const result = concurrencyStamp.safeParse('2026-08-23 12:34:56+00')
    expect(result.success).toBe(false)
    expect(result.error!.issues[0].message).toBe('updatedAt must be an ISO timestamp')
  })
})

describe('rowId', () => {
  it('accepts positive integers only', () => {
    expect(rowId.safeParse(1).success).toBe(true)
    for (const bad of [0, -1, 1.5, '1', null, undefined]) expect(rowId.safeParse(bad).success).toBe(false)
  })
})
