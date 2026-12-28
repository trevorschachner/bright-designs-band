import { describe, expect, it } from 'vitest'
import { addArrangement, addCustom, emptyCart, refreshLines } from '../cart'
import { requestSummary } from '../describe'
import { buildSeason, seasonChoices } from '../season'
import { buildTotals, buildWarnings, parseRuntime } from '../summary'
import type { BuildArrangement } from '../types'

const part = (id: number, extra: Partial<BuildArrangement> = {}): BuildArrangement => ({
  id, slug: `p-${id}`, title: `Part ${id}`, scene: null, durationSeconds: 120, composer: null, audioUrl: null,
  showId: null, showTitle: null, showSlug: null, ...extra,
})

describe('season', () => {
  it('is next fall, and rolls over on June 1', () => {
    expect(buildSeason(new Date('2026-12-23T12:00:00'))).toBe('2027')
    expect(buildSeason(new Date('2027-05-31T12:00:00'))).toBe('2027')
    expect(buildSeason(new Date('2027-06-01T12:00:00'))).toBe('2028')
    expect(seasonChoices(new Date('2027-01-10T12:00:00'))).toEqual(['2027', '2028', '2029'])
  })
})

describe('build summary', () => {
  it('adds the known lengths and counts the unknown ones', () => {
    let cart = addArrangement(emptyCart(), part(1, { durationSeconds: 105 }))
    cart = addArrangement(cart, part(2, { durationSeconds: null }))
    cart = addCustom(cart, { songTitle: 'New', artist: '', link: '', notes: '', role: null })
    expect(buildTotals(cart.lines)).toEqual({ movements: 3, seconds: 105, unknownLengths: 2 })
  })

  it('reads a runtime the way directors type it', () => {
    expect(parseRuntime('7:30')).toBe(450)
    expect(parseRuntime('about 8 minutes')).toBe(480)
    expect(parseRuntime('7.5 min')).toBe(450)
    expect(parseRuntime('not sure')).toBeNull()
  })

  it('nudges about a missing opener or closer, a long show, a long runtime and a missing part', () => {
    expect(buildWarnings([])).toEqual([])
    let cart = addArrangement(emptyCart(), part(1, { scene: 'Opener' }))
    expect(buildWarnings(cart.lines)).toEqual(['No closer yet.'])
    cart = addCustom(cart, { songTitle: 'End', artist: '', link: '', notes: '', role: 'Closer' })
    expect(buildWarnings(cart.lines)).toEqual([])

    let long = emptyCart()
    for (const id of [1, 2, 3, 4, 5]) long = addArrangement(long, part(id, { scene: id === 1 ? 'Opener' : id === 5 ? 'Closer' : null }))
    const warnings = buildWarnings(long.lines, '8:00')
    expect(warnings[0]).toMatch(/^5 movements/)
    expect(warnings[1]).toMatch(/longer than your target/)
    expect(buildWarnings(refreshLines(long, []).lines).at(-1)).toMatch(/no longer in the catalog/)
  })
})

describe('requestSummary', () => {
  it('reads as plain text with the changes and our note under each movement', () => {
    const text = requestSummary({
      status: 'in_review',
      directorName: 'Dana Director',
      directorEmail: 'dana@school.example',
      directorRole: 'Band director',
      school: 'Riverside High School',
      season: '2027',
      bandSize: { winds: 60, battery: 12, frontEnsemble: null, guard: null },
      level: null,
      services: ['winds', 'drill'],
      targetRuntime: '7:30',
      deadline: null,
      notes: 'We march 96.',
      lines: [
        { kind: 'arrangement', title: 'El Dorado', showTitle: 'Gold Rush', durationSeconds: 105, scene: 'Opener',
          changes: [{ kind: 'length', note: 'Cut to 1:20' }], brief: null, lineStatus: 'needs_quote', clientNote: 'We can do that.' },
        { kind: 'new_custom', title: 'Clair de Lune', showTitle: null, durationSeconds: null, scene: 'Ballad', changes: [],
          brief: { songTitle: 'Clair de Lune', artist: 'Debussy', link: 'https://example.com/c', notes: 'Slow', role: 'Ballad' },
          lineStatus: 'pending', clientNote: null },
      ],
    })
    expect(text).toContain('Show build: Riverside High School, 2027 season')
    expect(text).toContain('Dana Director, Band director <dana@school.example>')
    expect(text).toContain('Status: In review')
    expect(text).toContain('1. El Dorado (from Gold Rush · Opener · 1:45) [Needs a quote]')
    expect(text).toContain('   Change: ')
    expect(text).toContain('Cut to 1:20')
    expect(text).toContain('   Our note: We can do that.')
    expect(text).toContain('2. New custom: Clair de Lune (Debussy · Ballad)')
    expect(text).toContain('   Link: https://example.com/c')
    expect(text).toContain('Target runtime: 7:30')
  })
})
