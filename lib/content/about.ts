/**
 * About page copy (/about). This is the single place to edit About copy:
 * headings, story, section intros, the pull quote choice and the closing call.
 *
 * Not here: the team (lib/data/team.ts), colleagues (lib/data/colleagues.ts),
 * schools (lib/data/clients.ts), testimonial text (lib/data/testimonials.ts),
 * and SEO title/description (app/about/layout.tsx).
 *
 * Markup: wrap words in **double asterisks** to emphasize them. In the
 * headline that colors them sky blue; in the story it sets them in white
 * semibold. Nothing else is parsed.
 */

export type AboutLink = { label: string; href: string };

export type AboutContent = {
  intro: {
    /** The page's only h1. */
    headline: string;
    subtitle: string;
    /** Shown as program columns, one string per paragraph. */
    story: string[];
  };
  team: { heading: string; intro: string };
  pullQuote: {
    /** Author of a testimonial in lib/data/testimonials.ts. */
    author: string;
    /** Quote only the first sentence (the full testimonial is long). */
    firstSentenceOnly: boolean;
  };
  colleagues: { heading: string; intro: string };
  schools: { heading: string; intro: string };
  call: {
    heading: string;
    body: string;
    primary: AboutLink;
    secondary: AboutLink;
  };
};

export const aboutContent: AboutContent = {
  intro: {
    headline: 'About Bright Designs',
    subtitle: 'We write music, drill and choreography for high school marching bands.',
    story: [
      'We started Bright Designs in 2017 as three friends writing for bands we knew. All three of us had marched drum corps. We still write shows because it’s fun, and we want to be the best at it. We still remember the shows we marched. We want the students we write for to remember theirs, too.',
      'We like working with a band for several seasons. Once we’ve heard the students play and seen them rehearse, we have a better idea of what to put in the next book.',
      'Mark Shelton joined us in 2026 to lead business development and write drill. You’ll talk with the people writing your show as we work through the score and see how the drill looks on the field.',
    ],
  },
  team: {
    heading: 'The design team',
    intro: 'We work out how the music, drill and choreography fit together before they go on the field.',
  },
  pullQuote: {
    author: 'Dr. Chris Lee',
    firstSentenceOnly: true,
  },
  colleagues: {
    heading: 'Colleagues',
    intro: 'We work with these friends on percussion, sound design and guard choreography.',
  },
  schools: {
    heading: 'Bands we work with',
    intro: 'We write for over 25 schools a year.',
  },
  call: {
    heading: 'Show inquiries',
    body: 'Mark usually takes the first call. He’ll ask about your students, what you marched last season and what you’d like to do next.',
    primary: { label: 'Request a call', href: '/contact' },
    secondary: { label: 'Browse the catalog', href: '/shows' },
  },
};
