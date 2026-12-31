import type { ShowDifficulty } from '@/lib/validation/enums'

export type CollectionGroup = 'level' | 'size' | 'theme' | 'season'

export interface CollectionConfig {
  slug: string
  title: string // <title>
  h1: string
  description: string // meta description, 100-160 chars
  group: CollectionGroup
  keywords: string[]
  filter: { difficulty?: ShowDifficulty; tags?: string[]; yearMin?: number }
  relatedCollections: string[] // slugs
  relatedArticles: { title: string; href: string }[]
}

/** A collection page is published only when at least this many shows match (lib/services/collections.ts). */
export const MIN_COLLECTION_SHOWS = 2

const DESIGNER_ARTICLE = { title: 'How to Choose a Marching Band Show Designer', href: '/blog/how-to-choose-a-designer' }

export const collections: CollectionConfig[] = [
  {
    slug: 'easy-marching-band-shows',
    title: 'Easy Marching Band Shows (Grade 2) | Bright Designs',
    h1: 'Easy Marching Band Shows (Grade 2)',
    description: 'Grade 2 music for younger bands. Listen to the surf guitar tunes in Ride the Wave or the ballad from Excalibur.',
    group: 'level',
    keywords: ['easy marching band shows', 'grade 2 marching band shows', 'beginner marching band shows', 'marching band shows for young bands'],
    filter: { difficulty: 'Beginner' },
    relatedCollections: ['grade-3-marching-band-shows', 'competitive-marching-band-shows', 'small-band-marching-band-shows', 'new-marching-band-shows-2027'],
    relatedArticles: [DESIGNER_ARTICLE],
  },
  {
    slug: 'grade-3-marching-band-shows',
    title: 'Grade 3 Marching Band Shows | Bright Designs',
    h1: 'Grade 3 Marching Band Shows',
    description: 'Compare intermediate marching band scores, from the haunted house in The Uninvited to the runaway train in Off the Rails.',
    group: 'level',
    keywords: ['grade 3 marching band shows', 'intermediate marching band shows', 'grade 4 marching band shows', 'marching band shows for sale'],
    filter: { difficulty: 'Intermediate' },
    relatedCollections: ['easy-marching-band-shows', 'competitive-marching-band-shows', 'small-band-marching-band-shows', 'new-marching-band-shows-2027'],
    relatedArticles: [DESIGNER_ARTICLE],
  },
  {
    slug: 'competitive-marching-band-shows',
    title: 'Competitive Marching Band Shows (Grade 4–5) | Bright Designs',
    h1: 'Competitive Marching Band Shows (Grade 4–5)',
    description: 'Grade 4–5 wind writing with longer technical passages and exposed solos. Listen to Worlds Apart, True North and more.',
    group: 'level',
    keywords: ['competitive marching band shows', 'BOA marching band shows', 'state finalist marching band shows', 'grade 5 marching band shows'],
    filter: { difficulty: 'Advanced' },
    relatedCollections: ['easy-marching-band-shows', 'grade-3-marching-band-shows', 'small-band-marching-band-shows', 'new-marching-band-shows-2027'],
    relatedArticles: [DESIGNER_ARTICLE],
  },
  {
    slug: 'small-band-marching-band-shows',
    title: 'Marching Band Shows for Small Bands | Bright Designs',
    h1: 'Marching Band Shows for Small Bands',
    description: 'Music written for small wind sections. Compare how the parts fit together in Pale Blue Dot, Immortal and Off the Rails.',
    group: 'size',
    keywords: ['marching band shows for small bands', 'small school marching band shows', 'small band marching shows'],
    filter: { tags: ['Small Band'] },
    relatedCollections: ['easy-marching-band-shows', 'grade-3-marching-band-shows', 'competitive-marching-band-shows'],
    relatedArticles: [DESIGNER_ARTICLE],
  },
  {
    slug: 'indoor-winds-shows',
    title: 'Indoor Winds Shows | Bright Designs',
    h1: 'Indoor Winds Shows',
    description: 'Compare two indoor winds programs for Travelers Rest, from the swing of Moanin’ to the clicks and snaps in Make Some Noise.',
    group: 'size',
    keywords: ['indoor winds shows', 'winter winds show', 'indoor winds marching band show', 'winds show for sale'],
    filter: { tags: ['Indoor Winds'] },
    relatedCollections: ['easy-marching-band-shows', 'grade-3-marching-band-shows', 'competitive-marching-band-shows'],
    relatedArticles: [DESIGNER_ARTICLE],
  },
  {
    slug: 'new-marching-band-shows-2027',
    title: 'New Marching Band Shows for 2027 | Bright Designs',
    h1: 'New Marching Band Shows for 2027',
    description: 'Music from 2025 and later for bands planning their 2027 season. Ask us to check a title against your circuit.',
    group: 'season',
    keywords: ['new marching band shows 2027', '2027 marching band show', 'new marching band shows', 'marching band shows for 2027 season'],
    filter: { yearMin: 2025 },
    relatedCollections: ['easy-marching-band-shows', 'grade-3-marching-band-shows', 'competitive-marching-band-shows'],
    relatedArticles: [DESIGNER_ARTICLE],
  },
  {
    slug: 'space-marching-band-shows',
    title: 'Space and Sky Marching Band Shows | Bright Designs',
    h1: 'Space and Sky Marching Band Shows',
    description: 'Listen to the music of Pale Blue Dot, Worlds Apart and True North, from the planets in Holst’s score to the northern lights.',
    group: 'theme',
    keywords: ['space marching band show', 'space themed marching band shows', 'marching band show themes'],
    filter: { tags: ['Theme: Space'] },
    relatedCollections: ['western-marching-band-shows', 'dark-marching-band-shows', 'grade-3-marching-band-shows'],
    relatedArticles: [DESIGNER_ARTICLE],
  },
  {
    slug: 'western-marching-band-shows',
    title: 'Western and Americana Marching Band Shows | Bright Designs',
    h1: 'Western and Americana Marching Band Shows',
    description: 'Three takes on the American West. Listen for Morricone in Gold Rush, Ozzy Osbourne in Off the Rails and Vivaldi on the Kansas plains.',
    group: 'theme',
    keywords: ['western marching band show', 'americana marching band shows', 'western themed marching band shows'],
    filter: { tags: ['Theme: Western'] },
    relatedCollections: ['dark-marching-band-shows', 'rock-and-pop-marching-band-shows', 'grade-3-marching-band-shows'],
    relatedArticles: [DESIGNER_ARTICLE],
  },
  {
    slug: 'dark-marching-band-shows',
    title: 'Dark and Haunting Marching Band Shows | Bright Designs',
    h1: 'Dark and Haunting Marching Band Shows',
    description: 'Compare a lullaby in a haunted house, a vampire story set to Olivia Rodrigo and a gargoyle coming to life.',
    group: 'theme',
    keywords: ['dark marching band show', 'haunted marching band show', 'spooky marching band shows'],
    filter: { tags: ['Theme: Dark'] },
    relatedCollections: ['rock-and-pop-marching-band-shows', 'art-marching-band-shows', 'grade-3-marching-band-shows'],
    relatedArticles: [DESIGNER_ARTICLE],
  },
  {
    slug: 'rock-and-pop-marching-band-shows',
    title: 'Rock and Pop Marching Band Shows | Bright Designs',
    h1: 'Rock and Pop Marching Band Shows',
    description: 'Rock and pop for marching band, from the Beach Boys and the Beatles to Queen, Metallica and Olivia Rodrigo.',
    group: 'theme',
    keywords: ['rock marching band show', 'pop marching band show', 'Queen marching band show', 'rock and pop marching band shows'],
    filter: { tags: ['Theme: Rock & Pop'] },
    relatedCollections: ['art-marching-band-shows', 'classical-marching-band-shows', 'grade-3-marching-band-shows'],
    relatedArticles: [DESIGNER_ARTICLE],
  },
  {
    slug: 'art-marching-band-shows',
    title: 'Art and Color Marching Band Shows | Bright Designs',
    h1: 'Art and Color Marching Band Shows',
    description: 'Listen to the music behind a field of dots, a wall of street art and a sketch that comes to life on the field.',
    group: 'theme',
    keywords: ['art themed marching band show', 'color marching band show', 'art marching band shows'],
    filter: { tags: ['Theme: Art'] },
    relatedCollections: ['classical-marching-band-shows', 'nature-marching-band-shows', 'grade-3-marching-band-shows'],
    relatedArticles: [DESIGNER_ARTICLE],
  },
  {
    slug: 'classical-marching-band-shows',
    title: 'Classical and Opera Marching Band Shows | Bright Designs',
    h1: 'Classical and Opera Marching Band Shows',
    description: 'Hear how Mozart and Purcell fit into an Arthurian legend or how Rossini and Beethoven share a show with Queen.',
    group: 'theme',
    keywords: ['classical marching band show', 'opera marching band show', 'classical marching band shows'],
    filter: { tags: ['Theme: Classical'] },
    relatedCollections: ['nature-marching-band-shows', 'story-marching-band-shows', 'grade-3-marching-band-shows'],
    relatedArticles: [DESIGNER_ARTICLE],
  },
  {
    slug: 'nature-marching-band-shows',
    title: 'Nature and Seasons Marching Band Shows | Bright Designs',
    h1: 'Nature and Seasons Marching Band Shows',
    description: 'Marching band music about animals, weather and the seasons, from a phoenix rising to a wolf pack hunting by moonlight.',
    group: 'theme',
    keywords: ['nature marching band show', 'animal marching band show', 'seasons marching band show'],
    filter: { tags: ['Theme: Nature'] },
    relatedCollections: ['story-marching-band-shows', 'space-marching-band-shows', 'grade-3-marching-band-shows'],
    relatedArticles: [DESIGNER_ARTICLE],
  },
  {
    slug: 'story-marching-band-shows',
    title: 'Story-Driven and Theatrical Marching Band Shows',
    h1: 'Story-Driven and Theatrical Marching Band Shows',
    description: 'Listen for the sound of a newsroom on deadline, a train running off the rails and a marionette cutting its strings.',
    group: 'theme',
    keywords: ['story marching band show', 'theatrical marching band show', 'narrative marching band shows'],
    filter: { tags: ['Theme: Story'] },
    relatedCollections: ['space-marching-band-shows', 'western-marching-band-shows', 'grade-3-marching-band-shows'],
    relatedArticles: [DESIGNER_ARTICLE],
  },
]

export function getCollectionBySlug(slug: string): CollectionConfig | undefined {
  return collections.find((c) => c.slug === slug)
}

/**
 * Every tag name a collection filters on. Collections match tags by exact
 * name, so renaming or deleting one of these tags empties its collection page
 * (it 404s and leaves the sitemap). lib/actions/tags.ts refuses both (#130).
 */
export function collectionTagNames(): string[] {
  return [...new Set(collections.flatMap((c) => c.filter.tags ?? []))]
}

/** The collections whose filter names this tag (exact, case-sensitive match, as matchesFilter does). */
export function collectionsUsingTag(name: string): CollectionConfig[] {
  return collections.filter((c) => c.filter.tags?.includes(name))
}

export type ShowFacts = { difficulty: string | null; year: number | null; tagNames: string[] }

export function matchesFilter(show: ShowFacts, filter: CollectionConfig['filter']): boolean {
  if (filter.difficulty && show.difficulty !== filter.difficulty) return false
  if (filter.yearMin && !(show.year && show.year >= filter.yearMin)) return false
  if (filter.tags && !filter.tags.every((t) => show.tagNames.includes(t))) return false
  return true
}

export function collectionsForShow(show: ShowFacts): CollectionConfig[] {
  return collections.filter((c) => matchesFilter(show, c.filter))
}
