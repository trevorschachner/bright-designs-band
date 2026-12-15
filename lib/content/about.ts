export type AboutContent = {
  intro: {
    /** The page's only h1. */
    headline: string;
    subtitle: string;
  };
  team: { heading: string; intro: string; bioLabel: string };
  pullQuote: {
    /** Author of a testimonial in lib/data/testimonials.ts. */
    author: string;
    /** Quote only the first sentence (the full testimonial is long). */
    firstSentenceOnly: boolean;
  };
  colleagues: { heading: string; intro: string };
  schools: { heading: string; intro: string };
};

export const aboutContent: AboutContent = {
  intro: {
    headline: 'About Bright Designs',
    subtitle: 'Bright Designs started in 2017 with three friends who’d marched drum corps and were writing for bands they knew. Mark joined Trevor, Brighton and Ryan in 2026 to write drill and lead business development.',
  },
  team: {
    heading: 'Our team',
    intro: 'We like coming back to a band. Once we’ve heard your students play and watched them rehearse, we have a much better idea of what to write next year.',
    bioLabel: 'Read bio',
  },
  pullQuote: {
    author: 'Dr. Chris Lee',
    firstSentenceOnly: true,
  },
  colleagues: {
    heading: 'Colleagues',
    intro: 'These are the people we work with on percussion, sound design and guard choreography.',
  },
  schools: {
    heading: 'Bands we work with',
    intro: 'Become a part of our exclusive programs.',
  },
};
