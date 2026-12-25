import { describe, expect, it } from 'vitest'
import { redactPrivateLinks, redactUrl } from '../redact'

const TOKEN = 'Zk3vX9_aQ-1bC2dE3fG4hI5jK6lM7nO8pQ9rS0tU1vW'

describe('private build links in analytics', () => {
  it('replaces the token wherever a URL appears', () => {
    expect(redactUrl(`https://brightdesigns.band/my-show/${TOKEN}?sent=1`)).toBe('https://brightdesigns.band/my-show/[private]?sent=1')
    expect(redactUrl('/shows/gold-rush')).toBe('/shows/gold-rush')
  })

  it('cleans every string property of an event and leaves the rest', () => {
    const event = redactPrivateLinks({
      properties: { $current_url: `https://x.test/my-show/${TOKEN}`, $pathname: `/my-show/${TOKEN}`, lines: 3, source: 'builder' },
      $set: { $initial_current_url: `https://x.test/my-show/${TOKEN}` },
    })
    expect(JSON.stringify(event)).not.toContain(TOKEN)
    expect(event.properties).toMatchObject({ $pathname: '/my-show/[private]', lines: 3, source: 'builder' })
    expect(redactPrivateLinks(null)).toBeNull()
  })
})
