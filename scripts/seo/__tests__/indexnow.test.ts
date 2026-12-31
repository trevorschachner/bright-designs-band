import { describe, expect, it } from 'vitest'
import { existsSync, readFileSync } from 'fs'
import path from 'path'
import { INDEXNOW_KEY, indexNowBody, sitemapUrls } from '../indexnow'

describe('indexnow', () => {
  it('serves the key file the request points at', () => {
    const file = path.resolve(__dirname, '../../../public', `${INDEXNOW_KEY}.txt`)
    expect(existsSync(file)).toBe(true)
    expect(readFileSync(file, 'utf8').trim()).toBe(INDEXNOW_KEY)
  })

  it('reads every loc from a sitemap', () => {
    const xml = '<urlset><url><loc>https://brightdesigns.band</loc></url><url><loc> https://brightdesigns.band/shows </loc></url></urlset>'
    expect(sitemapUrls(xml)).toEqual(['https://brightdesigns.band', 'https://brightdesigns.band/shows'])
  })

  it('sends only our own URLs, once each, with the key location', () => {
    const body = indexNowBody([
      'https://brightdesigns.band/shows',
      'https://brightdesigns.band/shows',
      'https://example.com/elsewhere',
      'not a url',
    ])
    expect(body).toEqual({
      host: 'brightdesigns.band',
      key: INDEXNOW_KEY,
      keyLocation: `https://brightdesigns.band/${INDEXNOW_KEY}.txt`,
      urlList: ['https://brightdesigns.band/shows'],
    })
  })
})
