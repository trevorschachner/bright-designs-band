export type BlogCategory = 'guide' | 'case-study' | 'article'

export interface BlogPost {
  slug: string
  title: string
  description: string
  excerpt: string
  author: string
  datePublished: string
  dateModified?: string
  category: BlogCategory
  tags: string[]
  readingTime: number
  image?: string
  featured?: boolean
  href: string
}

export interface CaseStudy extends BlogPost {
  school: string
  location: string
  badge: string
}

export const BLOG_POSTS: BlogPost[] = [
  {
    slug: 'how-to-choose-a-designer',
    title: 'How to Choose a Marching Band Show Designer',
    description:
      'A guide for band directors on choosing a custom show designer: how to avoid ghosting, missed deadlines, and unplayable parts.',
    excerpt:
      'Before you sign, ask who will answer your emails, when the full score will arrive and what happens if a part needs a rewrite.',
    author: 'Bright Designs',
    datePublished: '2024-11-01',
    dateModified: '2026-12-01',
    category: 'guide',
    tags: ['band director', 'show design', 'BOA', 'tips', 'reliability'],
    readingTime: 6,
    featured: true,
    href: '/blog/how-to-choose-a-designer',
  },
  {
    slug: 'case-studies',
    title: 'Success Stories: Travelers Rest, Dorman & Alpharetta',
    description:
      'See how our custom designs helped these programs achieve State Medalist and BOA Finalist status through strategic show design.',
    excerpt:
      'Real results from real programs — from 14th place to State Medalist, and from regional to national-caliber competition.',
    author: 'Bright Designs',
    datePublished: '2024-10-01',
    dateModified: '2026-12-01',
    category: 'case-study',
    tags: ['case study', 'success stories', 'BOA', 'state finalist', 'South Carolina', 'Georgia'],
    readingTime: 4,
    href: '/blog/case-studies',
  },
]

export const CASE_STUDIES: CaseStudy[] = [
  {
    slug: 'travelers-rest',
    school: 'Travelers Rest High School',
    location: 'Travelers Rest, SC',
    badge: 'State Medalist',
    title: 'Travelers Rest High School: From 14th Place to State Medalist',
    description:
      'How strategic show design helped Travelers Rest High School become a consistent State Medalist and BOA Regional Finalist.',
    excerpt:
      'At Travelers Rest we brought the winds and guard closer together and kept the wind parts in ranges where the students could play with a full sound.',
    author: 'Bright Designs',
    datePublished: '2024-10-01',
    dateModified: '2026-12-01',
    category: 'case-study',
    tags: ['case study', 'Travelers Rest', 'South Carolina', 'state medalist', 'BOA regional'],
    readingTime: 5,
    href: '/blog/case-studies/travelers-rest',
  },
  {
    slug: 'dorman',
    school: 'Dorman High School',
    location: 'Roebuck, SC',
    badge: '5A State Finalist',
    title: 'Dorman High School: 5A Excellence at Scale',
    description:
      'How Bright Designs helps Dorman High School maintain State Finalist status with large-scale, high-clarity production design.',
    excerpt:
      'How do you keep the woodwind line clear when a large low brass section comes in? Here’s how we scored it at Dorman.',
    author: 'Bright Designs',
    datePublished: '2024-10-05',
    dateModified: '2026-12-01',
    category: 'case-study',
    tags: ['case study', 'Dorman', 'South Carolina', 'SCBDA 5A', 'state finalist'],
    readingTime: 5,
    href: '/blog/case-studies/dorman',
  },
  {
    slug: 'alpharetta',
    school: 'Alpharetta High School',
    location: 'Alpharetta, GA',
    badge: 'BOA Finalist',
    title: 'Alpharetta High School: Sophistication in Design',
    description:
      'Custom wind and percussion arrangements written for Alpharetta High School\'s section strengths and BOA competition.',
    excerpt:
      'We started with the players Alpharetta wanted to feature. The book included a flute and clarinet duet and a trombone quartet.',
    author: 'Bright Designs',
    datePublished: '2024-10-10',
    dateModified: '2026-12-01',
    category: 'case-study',
    tags: ['case study', 'Alpharetta', 'Georgia', 'BOA', 'BOA finalist', 'Atlanta'],
    readingTime: 5,
    href: '/blog/case-studies/alpharetta',
  },
]

export function getAllPosts(): BlogPost[] {
  return BLOG_POSTS
}

export function getPostBySlug(slug: string): BlogPost | undefined {
  return BLOG_POSTS.find((p) => p.slug === slug)
}

export function getCaseStudyBySlug(slug: string): CaseStudy | undefined {
  return CASE_STUDIES.find((cs) => cs.slug === slug)
}

export function formatDate(dateString: string): string {
  return new Date(dateString).toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    // Date-only strings parse as UTC midnight. Without this the rendered date
    // slips a day behind the adjacent <time dateTime> attribute on any host
    // in a negative UTC offset.
    timeZone: 'UTC',
  })
}

export const CATEGORY_LABELS: Record<BlogCategory, string> = {
  guide: 'Guide',
  'case-study': 'Case Study',
  article: 'Article',
}

export const CATEGORY_COLORS: Record<BlogCategory, string> = {
  guide: 'bg-brand-electric text-brand-midnight',
  'case-study': 'bg-brand-midnight text-white',
  article: 'bg-muted text-foreground',
}
