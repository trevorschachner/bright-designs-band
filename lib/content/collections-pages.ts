/**
 * Copy for the collection pages: the index (/collections) and the parts every
 * /collections/[slug] page shares. This is the single place to edit them.
 * Each page ends with the site-wide call to action
 * (components/layout/cta-section.tsx).
 *
 * Not here: each collection's name, description and filter (lib/collections.ts)
 * and its intro and FAQ (content/collections/<slug>.md).
 *
 * Words to keep: a catalog show is music only (wind book, percussion book,
 * sound design), and drill is always written new as a separate service. The
 * music services are Custom music, Build your own show and Full show resale.
 * No prices, and no reply times.
 */

export const collectionsIndexContent = {
  hero: {
    headline: 'Show collections',
    body: 'Our shows grouped by grade, band size and theme.',
  },
  intro:
    'Every show here is one we wrote for a real program, and every one is for sale as a complete show or as movements for a show you build from our library. Start with your band’s grade level or size, or browse by theme if you already know the story you want to tell. Pricing is quoted per program; tell us which show you are looking at and we will send a quote.',
  /** Section headings, in page order. */
  sections: {
    level: 'By difficulty',
    size: 'By band size',
    indoor: 'Indoor winds',
    theme: 'By theme',
    season: 'By season',
  },
  /** After the number of shows on each card. */
  count: { one: 'show', many: 'shows' },
} as const;

export const collectionPageContent = {
  /** Under the lead of every collection. */
  buying:
    'Every show here is for sale as written, with its wind book, percussion book and sound design, or as movements for a show you build from our library. Drill is written new for your band, as a separate service. Pricing is quoted per program.',
  /** `{collection}` is the collection's name; it prefills the contact form. */
  ask: { label: 'Ask about a show in this collection', interest: 'Collection: {collection}' },
  allShows: { label: 'See all shows', href: '/shows' },
  empty: {
    heading: 'No shows in this collection yet',
    body: 'The full catalog has every show we have for sale.',
  },
  about: { heading: 'About these shows' },
  faq: { heading: 'Questions directors ask' },
  related: { heading: 'Related collections' },
  readNext: { heading: 'Read next' },
} as const;
