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
    body: 'If you know your grade level, start there. If you already have an idea, skip down to the themes.',
  },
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
    'Each show comes with its wind book, percussion book and sound design. We write drill separately for your band. Catalog shows are held for one band per circuit each season, and you can also pick movements from different shows and have us make them one.',
  /** `{collection}` is the collection's name; it prefills the contact form. */
  ask: { label: 'Ask about a show', interest: 'Collection: {collection}' },
  allShows: { label: 'See all shows', href: '/shows' },
  empty: {
    heading: 'No shows in this collection yet',
    body: 'You can listen to all of our shows in the catalog.',
  },
  about: { heading: 'Where to start' },
  faq: { heading: 'Questions directors ask' },
  related: { heading: 'Related collections' },
  readNext: { heading: 'Read next' },
} as const;
