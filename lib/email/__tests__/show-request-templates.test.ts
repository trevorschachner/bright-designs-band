import { beforeEach, describe, expect, it } from 'vitest'
import { generateShowRequestDirectorTemplate, generateShowRequestTeamTemplate } from '../templates'

beforeEach(() => {
  process.env.NEXT_PUBLIC_SITE_URL = 'https://brightdesigns.band'
})

const LINK = 'https://brightdesigns.band/my-show/Zk3vX9_aQ-1bC2dE3fG4hI5jK6lM7nO8pQ9rS0tU1vW'

describe('show build emails', () => {
  it('the team copy has the whole request and the admin link', () => {
    const { html, text } = generateShowRequestTeamTemplate({
      directorName: 'Dana Director',
      directorEmail: 'dana@school.example',
      directorRole: 'Band director',
      school: 'Riverside <High> School',
      season: '2027',
      bandSize: 'Winds 60',
      level: null,
      services: ['Winds', 'Drill'],
      targetRuntime: '7:30',
      deadline: null,
      notes: 'We march 96.',
      lines: [
        { kind: 'arrangement', title: 'El Dorado', detail: 'from Gold Rush', role: 'Opener', length: '1:45', changes: [{ label: 'Shorter or longer', note: 'Cut to 1:20' }] },
        { kind: 'new_custom', title: 'Clair de Lune', detail: 'Debussy', role: 'Ballad', link: 'https://example.com/c', notes: 'Slow', changes: [] },
      ],
      dealType: 'Partial custom',
      adminUrl: 'https://brightdesigns.band/admin/requests/abc',
    })
    for (const body of [html, text]) {
      expect(body).toContain('El Dorado')
      expect(body).toContain('Cut to 1:20')
      expect(body).toContain('Clair de Lune')
      expect(body).toContain('We march 96.')
      expect(body).toContain('https://brightdesigns.band/admin/requests/abc')
      expect(body).toContain('Partial custom')
    }
    expect(html).not.toContain('Riverside <High> School')
    expect(html).toContain('Riverside &lt;High&gt; School')
  })

  it('the director copy carries our titles, a count and the link, and none of their own words', () => {
    for (const kind of ['submitted', 'draft'] as const) {
      const { html, text } = generateShowRequestDirectorTemplate({
        kind,
        firstName: 'Dana',
        catalogTitles: ['El Dorado', 'The Ecstasy of Gold'],
        newCustomCount: 1,
        link: LINK,
      })
      for (const body of [html, text]) {
        expect(body).toContain('El Dorado')
        expect(body).toContain('The Ecstasy of Gold')
        expect(body).toContain(LINK)
        expect(body).toContain('Dana')
        expect(body).not.toContain('Clair de Lune')
      }
      expect(text).toMatch(/1 new custom/i)
    }
  })

  it('a name that is not a name is left out', () => {
    const { text } = generateShowRequestDirectorTemplate({
      kind: 'submitted',
      firstName: 'http://spam.example click',
      catalogTitles: [],
      newCustomCount: 2,
      link: LINK,
    })
    expect(text).not.toContain('spam.example')
  })
})
