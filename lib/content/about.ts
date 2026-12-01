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
    headline: 'We still write shows because **it’s fun.**',
    subtitle: 'Music, drill and choreography for high school marching bands.',
    story: [
      'We started Bright Designs in 2017 as three friends writing shows for bands we knew. All three of us marched drum corps. We wanted to write the kind of show we’d have wanted to march, with a book that fits the band, drill you can teach and a story you can follow from the stands.',
      'We write for over 25 schools a year now. We like sticking with a band long enough to know what the kids can do before we write a note. They get four seasons if they’re lucky. We still remember the shows we marched.',
      'Mark Shelton joined us in 2026 to lead business development and write drill. You’ll talk directly with the people writing your show, from the first call through the last rehearsal.',
    ],
  },
  team: {
    heading: 'Written by',
    intro: 'We write the music, drill and choreography and work out how they fit on the field.',
  },
  pullQuote: {
    author: 'Dr. Chris Lee',
    firstSentenceOnly: true,
  },
  colleagues: {
    heading: 'With help from',
    intro: 'We bring in these friends for work like percussion, sound design and guard choreography.',
  },
  schools: {
    heading: 'Performed by',
    intro: 'Some of the programs we’ve written for.',
  },
  call: {
    heading: 'Start with Mark',
    body: 'Mark usually takes the first call. He’ll watch your latest show and bring two or three ideas for next season. Once we know what you need, he’ll bring in the people who’ll write it.',
    primary: { label: 'Request a call', href: '/contact' },
    secondary: { label: 'Browse the catalog', href: '/shows' },
  },
};
