import { describe, expect, it } from 'vitest'
import { parseProgramNotes } from '../program-notes'
import { collections } from '@/lib/collections'
import { getCollectionContent } from '@/lib/content/collections'
describe('collection content files', () => {
  for (const c of collections) {
    it(`${c.slug} has a short lead, listening notes and 3+ FAQs`, () => {
      const { intro, faq } = getCollectionContent(c.slug)
      const [opening, ...notes] = parseProgramNotes(intro).sections
      const lead = opening.blocks[0]
      expect(lead.kind).toBe('p')
      if (lead.kind === 'p') expect(lead.text.split(/\s+/).length).toBeLessThanOrEqual(40)
      expect(notes.length).toBeGreaterThan(0)
      for (const note of notes) {
        expect(note.heading).toBeTruthy()
        expect(note.blocks.length).toBeGreaterThan(0)
      }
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
