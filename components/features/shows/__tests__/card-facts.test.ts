import { describe, it, expect } from 'vitest'
import { displayTags, musicLine, partTitle, showFacts } from '../card-facts'

describe('displayTags', () => {
  it('drops a duplicate left by stripping the "Theme: " prefix', () => {
    const tags = displayTags([
      { tag: { id: 1, name: 'Dark' } },
      { tag: { id: 2, name: 'Theme: Dark' } },
      { tag: { id: 3, name: 'Suspenseful' } },
    ])
    expect(tags.map((t) => t.name)).toEqual(['Dark', 'Suspenseful'])
  })

  it('drops a tag that only repeats the band size', () => {
    const tags = displayTags([{ tag: { id: 1, name: 'Small Band' } }, { tag: { id: 2, name: 'Playful' } }], 'small')
    expect(tags.map((t) => t.name)).toEqual(['Playful'])
  })
})

describe('showFacts', () => {
  it('lists difficulty, band size and length, skipping blanks', () => {
    expect(showFacts({ difficulty: 'Beginner', ensembleSize: 'small', duration: '6:38' })).toEqual([
      'Beginner',
      'Small band',
      '6:38',
    ])
    expect(showFacts({ difficulty: 'Advanced', ensembleSize: null, duration: null })).toEqual(['Advanced'])
  })
})

describe('part titles', () => {
  it('drops placeholder numbering', () => {
    expect(partTitle('Part 3 - Original Composition')).toBe('Original Composition')
    expect(partTitle('Part 2')).toBeNull()
    expect(partTitle('Toccata Andromeda')).toBe('Toccata Andromeda')
  })

  it('joins the music in show order without placeholders', () => {
    expect(musicLine([{ title: 'Part 1' }, { title: 'Toccata Andromeda' }, { title: 'Gravity' }, { title: null }])).toBe(
      'Toccata Andromeda · Gravity'
    )
  })
})
