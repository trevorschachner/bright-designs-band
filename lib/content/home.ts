export type Cta = { label: string; href: string };

export const homeContent = {
  hero: {
    body: 'A student gets four marching band shows at most, and they remember every one. We write the music, drill and choreography for those shows.',
    /** The outline button, then the filled one. */
    secondary: { label: 'Contact us', href: '/contact' } as Cta,
    primary: { label: 'View our shows', href: '/shows' } as Cta,
  },

  featured: {
    heading: 'Featured shows',
    intro:
      'We lean toward shows that are fun to perform, because that’s what gets students into it. Each one comes with the wind book, percussion book and sound design.',
    cta: { label: 'View all shows', href: '/shows' } as Cta,
    /** Shown when no show is marked as featured. */
    empty: { text: 'No featured shows right now.', cta: { label: 'Browse all shows', href: '/shows' } as Cta },
  },

  services: {
    heading: 'Design services',
    intro: 'We keep our list of bands short so each one gets our full attention. Hire us for the whole show or just the parts your staff isn’t writing.',
    cta: { label: 'See our services', href: '/services' } as Cta,
  },
} as const;
