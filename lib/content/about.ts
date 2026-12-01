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
    headline: 'Three friends writing shows for **bands we knew.**',
    subtitle: 'Friends who grew up in marching band, writing shows together since 2017.',
    story: [
      "Bright Designs started in 2017 as three friends writing shows for bands we knew. All three of us marched drum corps, and we wanted to give high school programs the kind of show we would have wanted to perform: music that fits the band in front of us, drill that's clean to teach, and a story the audience can follow from the stands.",
      'Today we write for **over 25 schools a year**. We still work the way we did at the start: you talk directly to the people writing your show, from the first call through the last rehearsal of the season.',
      'In 2026 **Mark Shelton** joined the team to lead business development and write drill, so more directors can start that conversation with us.',
    ],
  },
  team: {
    heading: 'Written by',
    intro: "The four people you'll talk to, from the first call to the last rehearsal.",
  },
  pullQuote: {
    author: 'Dr. Chris Lee',
    firstSentenceOnly: true,
  },
  colleagues: {
    heading: 'With',
    intro: 'The designers, arrangers and technicians we bring onto a show when it needs them.',
  },
  schools: {
    heading: 'Performed by',
    intro: "Programs we've written for, including:",
  },
  call: {
    heading: 'Your first call is usually with Mark.',
    body: "He'll watch your band's latest show before you talk and come with two or three ideas for next season. Once the project takes shape, he brings in the writers on this page.",
    primary: { label: 'Book a first call', href: '/contact' },
    secondary: { label: 'Browse the catalog', href: '/shows' },
  },
};
