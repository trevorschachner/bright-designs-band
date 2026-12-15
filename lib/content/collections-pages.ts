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
    body: 'Start with the grade your winds play comfortably, or pick a theme and compare the music across grades.',
  },
  sections: {
    level: 'By difficulty',
    group: 'Small bands, indoor winds and recent shows',
    theme: 'By theme',
  },
  /** After the number of shows on each card. */
  count: { one: 'show', many: 'shows' },
} as const;

export const collectionPageContent = {
  buying: 'Each show includes the wind book, percussion book and sound design. We write drill separately for your band.',
  /** `{collection}` is the collection's name; it prefills the contact form. */
  ask: { label: 'Ask about availability', interest: 'Collection: {collection}' },
  allShows: { label: 'See all shows', href: '/shows' },
  empty: {
    heading: 'No shows in this collection yet',
    body: 'You can still listen to music in the full catalog.',
  },
  about: { heading: 'Listening notes' },
  faq: { heading: 'Questions about the music' },
  related: { heading: 'Related collections' },
  readNext: { heading: 'Read next' },
} as const;
