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
        description: 'A guide for band directors: how to avoid ghosting, missed deadlines, and unplayable parts.',
        href: '/blog/how-to-choose-a-designer',
      },
      {
        title: 'Success Stories: Travelers Rest, Dorman, & Alpharetta',
        description: 'Three bands we’ve written for, what we wrote, and how their seasons went.',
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
    headline: 'The Blog',
    body: 'What we’ve learned writing shows for band directors, and the bands we’ve written for.',
  },
  articles: { heading: 'Articles', minutes: '{n} min read' },
  caseStudies: {
    heading: 'Case studies',
    all: { label: 'All case studies', href: '/blog/case-studies' },
  },
} as const;

export const caseStudiesContent = {
  hero: {
    headline: 'Success Stories',
    body: 'Three bands we’ve written for in South Carolina and Georgia: what they asked for, what we wrote, and how their seasons went.',
  },
  /** Screen-reader label for the list of case studies. */
  listLabel: 'Case studies',
  readLabel: 'Read the case study',
} as const;

/** Labels the article pages share. */
export const articleContent = {
  minutes: '{n} min read',
  backToBlog: { label: 'Back to Blog', href: '/blog' },
  allCaseStudies: { label: 'All Success Stories', href: '/blog/case-studies' },
} as const;
