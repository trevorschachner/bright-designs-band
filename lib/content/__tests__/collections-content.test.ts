import { describe, expect, it } from 'vitest'
import { parseProgramNotes } from '../program-notes'
import { collections } from '@/lib/collections'
import { getCollectionContent } from '@/lib/content/collections'
describe('collection content files', () => {
  for (const c of collections) {
    it(`${c.slug} has a short lead, real text about the shows and 3+ FAQs`, () => {
      const { intro, faq } = getCollectionContent(c.slug)
      expect(intro.split(/\s+/).length).toBeGreaterThanOrEqual(120)
      // The first paragraph is the page's lead.
      expect(intro.trim().split('\n')[0].split(/\s+/).length).toBeLessThanOrEqual(45)
      // A heading only parses when its text follows on the very next line.
      expect(parseProgramNotes(intro).sections.filter((s) => s.heading).length).toBeGreaterThanOrEqual(2)
      expect(faq.length).toBeGreaterThanOrEqual(3)
      expect(intro + faq.map((f) => f.answer).join(' ')).not.toContain('$')
    })
  }
  it('rejects unknown slugs', () => {
    expect(() => getCollectionContent('../etc/passwd')).toThrow('Unknown collection')
  })
  it('memoizes reads', () => {
    expect(getCollectionContent(collections[0].slug)).toBe(getCollectionContent(collections[0].slug))
  })
})
