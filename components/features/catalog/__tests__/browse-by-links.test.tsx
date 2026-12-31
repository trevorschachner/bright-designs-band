import { describe, expect, it, vi } from 'vitest'
import { renderToStaticMarkup } from 'react-dom/server'

vi.mock('@/lib/services/collections', () => ({ publishedCollections: vi.fn() }))

import { publishedCollections } from '@/lib/services/collections'
import { collections } from '@/lib/collections'
import { browseBy } from '@/lib/content/brand'
import { BrowseByLinks } from '../BrowseByLinks'

describe('BrowseByLinks', () => {
  it('links only the published collections', async () => {
    const first = collections.find((c) => c.slug === browseBy[0].slug)!
    vi.mocked(publishedCollections).mockResolvedValue([first])
    const html = renderToStaticMarkup(await BrowseByLinks({}))
    expect(html).toContain(`/collections/${browseBy[0].slug}`)
    expect(html).not.toContain(`/collections/${browseBy[1].slug}`)
  })

  it('renders nothing, instead of failing the page, when the counts cannot be read', async () => {
    vi.mocked(publishedCollections).mockRejectedValue(new Error('DATABASE_URL is not set'))
    expect(await BrowseByLinks({})).toBeNull()
  })
})
