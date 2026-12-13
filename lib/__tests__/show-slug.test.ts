import { describe, expect, it } from 'vitest'
import { showSlugBase } from '@/lib/slug'

// proxy.ts 308s /shows/<digits> to the show with that id (old links), so a
// show's own slug must never be all digits.
describe('showSlugBase', () => {
  it('prefixes an all-digit title so its URL is not read as a legacy id', () => {
    expect(showSlugBase('1985')).toBe('show-1985')
    expect(showSlugBase(' 2024! ')).toBe('show-2024')
  })
  it('leaves a normal title unchanged', () => {
    expect(showSlugBase('Girls on the Beach!')).toBe('girls-on-the-beach')
    expect(showSlugBase('1985 Revisited')).toBe('1985-revisited')
  })
  it('returns an empty base when the title has no letters or digits', () => {
    expect(showSlugBase('???')).toBe('')
  })
})
