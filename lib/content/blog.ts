/**
 * Copy for the pages that list our writing and downloads: /resources, /blog
 * and /blog/case-studies. This is the single place to edit their headings,
 * leads and link labels. Each page ends with the site-wide call to action
 * (components/layout/cta-section.tsx).
 *
 * Not here: the posts and case studies themselves, with their titles, dates
 * and excerpts (lib/blog/posts.ts); the text of each article
 * (app/blog/how-to-choose-a-designer/page.tsx and
 * app/blog/case-studies/[school]/page.tsx); the downloads (added in the
 * admin); and each page's SEO title and description (its `metadata` export).
 */

export const resourcesContent = {
  hero: {
    headline: 'Resources',
    body: 'Free guides for band directors and their staff.',
  },
  articles: {
    heading: 'Articles and guides',
    readLabel: 'Read the article',
    items: [
      {
        title: 'How to Choose a Marching Band Show Designer',
        description: 'Questions to ask about delivery dates, revisions and writing for your instrumentation.',
        href: '/blog/how-to-choose-a-designer',
      },
      {
        title: 'Travelers Rest, Dorman and Alpharetta',
        description: 'How we wrote for three different wind sections.',
        href: '/blog/case-studies',
      },
    ],
  },
  downloads: {
    heading: 'Downloads',
    downloadLabel: 'Download',
    empty: 'No downloads yet.',
  },
} as const;

export const blogContent = {
  hero: {
    headline: 'Blog',
    body: 'How to choose a designer and what went into the shows we wrote for Travelers Rest, Dorman and Alpharetta.',
  },
  articles: { heading: 'Articles', minutes: '{n} min read' },
  caseStudies: {
    heading: 'Case studies',
    all: { label: 'All case studies', href: '/blog/case-studies' },
  },
} as const;

export const caseStudiesContent = {
  hero: {
    headline: 'Case studies',
    body: 'How we handled staging at Travelers Rest, balance at Dorman and solo features at Alpharetta.',
  },
  /** Screen-reader label for the list of case studies. */
  listLabel: 'Case studies',
  readLabel: 'Read the case study',
} as const;

/** Labels the article pages share. */
export const articleContent = {
  minutes: '{n} min read',
  backToBlog: { label: 'Back to Blog', href: '/blog' },
  allCaseStudies: { label: 'All case studies', href: '/blog/case-studies' },
} as const;
