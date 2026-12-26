import { render, screen } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { AudioProvider } from '@/components/features/audio/AudioProvider'

let scores: Record<number, string> = {}
const getPerusalScoreKinds = vi.fn(async (_ids: number[]) => scores)
const show = { id: 1, slug: 'apex', title: 'Apex', thumbnailUrl: null, graphicUrl: null, imageUrl: null }
vi.mock('@/lib/services/arrangements', () => ({
  getPerusalScoreKinds,
  getArrangementSlugById: vi.fn(),
  getArrangementBySlug: vi.fn(async () => ({
    id: 10, slug: 'howl', title: 'Howl', composer: null, arranger: null, percussionArranger: null, description: null,
    grade: null, year: null, durationSeconds: null, scene: null, ensembleSize: null, commissioned: null,
    show, files: [], pieces: [],
  })),
}))
const sibling = (id: number, title: string) => ({ id, slug: title.toLowerCase(), title, composer: null, scene: null, durationSeconds: null, audioUrl: null })
vi.mock('@/lib/services/shows', () => ({ getShowArrangements: vi.fn(async () => [sibling(10, 'Howl'), sibling(11, 'Hunt')]) }))
vi.mock('next/navigation', () => ({ notFound: vi.fn(), permanentRedirect: vi.fn(), useRouter: () => ({ push: vi.fn() }), usePathname: () => '/arrangements/howl' }))

beforeEach(() => {
  scores = {}
  vi.stubEnv('NEXT_PUBLIC_SITE_URL', 'https://brightdesigns.band')
  vi.stubGlobal('ResizeObserver', class { observe() {} unobserve() {} disconnect() {} })
  window.history.replaceState(null, '', '/arrangements/howl')
})

async function renderPage() {
  const { default: Page } = await import('../[slug]/page')
  render(<AudioProvider>{await Page({ params: Promise.resolve({ slug: 'howl' }) })}</AudioProvider>)
}

describe('/arrangements/[slug] perusal score', () => {
  it('has no score button for a part with no score', async () => {
    scores = { 11: 'part' }
    await renderPage()
    expect(screen.queryByRole('button', { name: /perusal score|show score/i })).not.toBeInTheDocument()
  })

  it('asks about every part of the show, so a combined score is labelled', async () => {
    scores = { 10: 'full-show', 11: 'full-show' }
    await renderPage()
    expect(getPerusalScoreKinds).toHaveBeenLastCalledWith([10, 11])
    expect(screen.getByRole('button', { name: 'Full show score: Howl' })).toBeInTheDocument()
  })

  it('opens the form when the score link sent the visitor here', async () => {
    scores = { 10: 'part' }
    window.history.replaceState(null, '', '/arrangements/howl?score=request')
    await renderPage()
    expect(await screen.findByRole('dialog', { name: 'View perusal score' })).toBeInTheDocument()
  })
})
