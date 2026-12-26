import { beforeEach, describe, expect, it, vi } from 'vitest'
import { renderToStaticMarkup } from 'react-dom/server'
import { AudioProvider } from '@/components/features/audio/AudioProvider'

const makeShow = (programNotes: string) => ({
  show: { id: 1, slug: 'apex', title: 'Apex', description: 'Card blurb.', year: 2025, difficulty: 'Intermediate', duration: '7:30', programNotes, ensembleSize: 'medium', includes: 'winds, percussion', commissioned: 'Ola High School', youtubeUrl: null, graphicUrl: null, thumbnailUrl: null, createdAt: '2026-01-01T00:00:00.000Z' },
  showsToTags: [{ tag: { id: 1, name: 'Theme: Nature' } }],
})
const NOTES = 'A wolf-pack show for Ola High School (2025).\n\nWho it suits\nBands of 40 to 90 winds.\n\nStaging\nThe pack forms a wedge.'
let current = makeShow(NOTES)
const wolf = { id: 10, title: 'Hungry Like the Wolf', scene: 'Opener', audioUrl: null, slug: 'hungry-like-the-wolf', arranger: 'Brighton Barrineau', percussionArranger: 'Brady Hartness', year: 2025, grade: '3_4', durationSeconds: 80 }
let parts: unknown[] = [wolf]

vi.mock('@/lib/services/shows', () => ({
  getShowBySlug: vi.fn(async () => current),
  getShowArrangements: vi.fn(async () => parts),
  getPublicShowFiles: vi.fn(async () => []),
  getAllShowSlugs: vi.fn(async () => ['apex']),
  getSlugRedirect: vi.fn(async () => null),
  getRelatedShows: vi.fn(async () => []),
  getCollectionCounts: vi.fn(async () => ({ 'grade-3-marching-band-shows': 2 })),
}))
let scores: Record<number, string> = {}
const getPerusalScoreKinds = vi.fn(async (_ids: number[]) => scores)
vi.mock('@/lib/services/arrangements', () => ({ getPerusalScoreKinds }))
vi.mock('@/lib/services/pieces', () => ({ getPublicPiecesByArrangementIds: vi.fn(async () => ({ 10: [{ title: 'Hungry Like the Wolf', composer: 'Duran Duran' }] })) }))

beforeEach(() => {
  vi.stubEnv('NEXT_PUBLIC_SITE_URL', 'https://brightdesigns.band')
  current = makeShow(NOTES)
  parts = [wolf]
  scores = {}
})

/** The page's markup inside the site-wide audio context, as the root layout renders it. */
async function renderPage(slug = 'apex') {
  const { default: Page } = await import('../[slug]/page')
  const page = await Page({ params: Promise.resolve({ slug }) })
  return renderToStaticMarkup(<AudioProvider>{page}</AudioProvider>)
}

describe('show page', () => {
  it('does not render program notes, question headings or a FAQPage', async () => {
    const html = await renderPage()
    expect(html).not.toContain('What is Apex about?')
    expect(html).not.toContain('Who is Apex for?')
    expect(html).not.toContain('The pack forms a wedge.')
    expect(html).not.toContain('"@type":"FAQPage"')
  })
  it('keeps the facts: school, composers, duration schema and collection links', async () => {
    const html = await renderPage()
    expect(html).toContain('Written for Ola High School, 2025')
    expect(html).toContain('Duran Duran')
    expect(html).toContain('"duration":"PT7M30S"')
    expect(html).toContain('/collections/grade-3-marching-band-shows')
    expect(html).toContain('What&#x27;s Included')
  })
  it('renders What\'s Included once, after the arrangements (last on mobile)', async () => {
    const html = await renderPage()
    const included = html.indexOf('What&#x27;s Included')
    expect(html.lastIndexOf('What&#x27;s Included')).toBe(included)
    expect(included).toBeGreaterThan(html.indexOf('Show Arrangements'))
  })
  it('credits winds and percussion, and links an inquiry and the score per part', async () => {
    const html = await renderPage()
    expect(html).toContain('Winds: Brighton Barrineau · Percussion: Brady Hartness')
    expect(html).toContain('Opener · Grade 3-4 · 1:20')
    expect(html).toContain('Ask about this arrangement')
    expect(html).toContain('/contact?interest=Score%3A%20Hungry%20Like%20the%20Wolf')
    expect(html).not.toContain('Check Availability')
  })
  it('offers the perusal score only next to a part that has one', async () => {
    parts = [wolf, { ...wolf, id: 11, slug: 'howl', title: 'Howl' }]
    scores = { 11: 'part' }
    const html = await renderPage()
    expect(getPerusalScoreKinds).toHaveBeenLastCalledWith([10, 11])
    expect(html).toContain('aria-label="View perusal score: Howl"')
    expect(html).not.toContain('perusal score: Hungry Like the Wolf')
  })
  it('says the parts are not posted, instead of "0 arrangements", for a show with none', async () => {
    parts = []
    const html = await renderPage()
    expect(html).not.toMatch(/0 (arrangements|Movements)/i)
    expect(html).toContain('aren&#x27;t posted here yet')
  })
  it('credits the show\'s filled roles, with no row for a blank one', async () => {
    Object.assign(current.show, { programCoordinator: 'Ryan Wilhite', windArranger: 'Brighton Barrineau, Trevor Schachner', percussionArranger: 'Brady Hartness', soundDesigner: '   ', drillWriter: null })
    const html = await renderPage()
    expect(html).toMatch(/<dt[^>]*>Program coordinator:<\/dt>\s*<dd[^>]*>Ryan Wilhite<\/dd>/)
    expect(html).toMatch(/<dt[^>]*>Winds arranger:<\/dt>\s*<dd[^>]*>Brighton Barrineau, Trevor Schachner<\/dd>/)
    expect(html).toMatch(/<dt[^>]*>Percussion arranger:<\/dt>\s*<dd[^>]*>Brady Hartness<\/dd>/)
    expect(html).not.toContain('Sound designer')
    expect(html).not.toContain('Drill writer')
  })
  it('renders no credits list for a show with none on file', async () => {
    const html = await renderPage()
    expect(html).not.toContain('<dl')
  })
})
