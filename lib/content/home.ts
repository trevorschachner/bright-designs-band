export type Cta = { label: string; href: string };

export const homeContent = {
  hero: {
    body: 'A student gets four marching band shows at most, and they remember every one. We write the music, drill and choreography for those shows.',
    /** Under the lead, linking to the list of bands on /about. Results Trevor gave on 2026-12-31. */
    results: 'Bands we’ve written for have won state championships in South Carolina and Arkansas.',
    /** The outline button, then the filled one. */
    secondary: { label: 'Contact us', href: '/contact' } as Cta,
    primary: { label: 'View our shows', href: '/shows' } as Cta,
  },

  /** The two kinds of director we serve, straight under the hero: one buying a catalog show, one who wants a show written. */
  paths: {
    heading: 'Two ways to work with us',
    items: [
      {
        title: 'A show from our catalog',
        body: 'Hear the whole show before you decide. A good fit for a rebuilding year. One band per circuit each season.',
        cta: { label: 'Browse the show catalog', href: '/shows' } as Cta,
      },
      {
        title: 'A show written for your band',
        body: 'A new book for the students you have this year. For a band that’s ready for the next step after buying shows. It starts with a call.',
        cta: { label: 'See how custom works', href: '/services#custom-music' } as Cta,
      },
    ],
  },

  featured: {
    /** The small label above the heading. */
    label: 'Featured shows',
    heading: 'We lean toward shows that are fun to perform.',
    intro: 'We want your students to enjoy performing it and the audience to walk out humming something. Each show comes with the wind book, percussion book and sound design.',
    cta: { label: 'View all shows', href: '/shows' } as Cta,
    /** Shown when no show is marked as featured. */
    empty: { text: 'No featured shows right now.', cta: { label: 'Browse all shows', href: '/shows' } as Cta },
  },

  services: {
    label: 'Design services',
    heading: 'The whole show, or just the parts your staff isn’t writing.',
    intro:
      'Some directors want the whole show from us. Some already have a percussion or drill writer they like, and we’ll work with them.',
    cta: { label: 'See our services', href: '/services' } as Cta,
  },
} as const;
