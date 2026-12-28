export type Cta = { label: string; href: string };

export const homeContent = {
  hero: {
    body: 'A student gets four marching band shows at most, and they remember every one. We write the music, drill and choreography for those shows.',
    /** The outline button, then the filled one. */
    secondary: { label: 'Contact us', href: '/contact' } as Cta,
    primary: { label: 'View our shows', href: '/shows' } as Cta,
  },

  featured: {
    /** The small label above the heading. */
    label: 'Featured shows',
    heading: 'We lean toward shows that are fun to perform.',
    intro: 'We couldn’t tell you what place we got in high school. We can tell you every show we marched. So yes, a show can have layers, but we want your students to enjoy performing it and the audience to walk out humming something. Each one comes with the wind book, percussion book and sound design.',
    cta: { label: 'View all shows', href: '/shows' } as Cta,
    /** Shown when no show is marked as featured. */
    empty: { text: 'No featured shows right now.', cta: { label: 'Browse all shows', href: '/shows' } as Cta },
  },

  services: {
    label: 'Design services',
    heading: 'The whole show, or just the parts your staff isn’t writing.',
    intro:
      'Some directors want the whole show from us. Some already have a percussion writer or a drill writer they like, and that’s great. We love meeting new people. We don’t try to do a million schools, so we have time for either.',
    /** {bands} and {states} are counted from the client list (lib/data/clients.ts). */
    reach: 'We’ve written for {bands} bands in {states} states.',
    cta: { label: 'See our services', href: '/services' } as Cta,
  },
} as const;
