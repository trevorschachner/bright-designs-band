export type Cta = { label: string; href: string };

export const homeContent = {
  hero: {
    body: 'We write music, drill and choreography for high school bands. We put your rehearsal dates on the calendar first and work back from there. Music before summer, drill before Labor Day.',
    /** The outline button, then the filled one. */
    secondary: { label: 'Contact us', href: '/contact' } as Cta,
    primary: { label: 'View our shows', href: '/shows' } as Cta,
  },

  featured: {
    heading: 'Featured shows',
    intro:
      'Each catalog show includes the wind book, percussion book and sound design. We write drill separately for your band.',
    cta: { label: 'View all shows', href: '/shows' } as Cta,
    /** Shown when no show is marked as featured. */
    empty: { text: 'No featured shows right now.', cta: { label: 'Browse all shows', href: '/shows' } as Cta },
  },

  services: {
    heading: 'Design services',
    intro: 'Already have a percussion writer or someone on staff writing drill? We can take care of the parts you still need.',
    cta: { label: 'See our services', href: '/services' } as Cta,
  },
} as const;
