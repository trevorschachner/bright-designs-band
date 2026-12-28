export type AboutContent = {
  intro: {
    /** The page's only h1. */
    headline: string;
    subtitle: string;
    /** The story under the headline, one string per paragraph. */
    story: string[];
  };
  /** `label` is the small section name above each `heading`. */
  team: { label: string; heading: string; intro: string; bioLabel: string };
  pullQuote: {
    /** Author of a testimonial in lib/data/testimonials.ts. */
    author: string;
    /** Quote only the first sentence (the full testimonial is long). */
    firstSentenceOnly: boolean;
  };
  colleagues: { heading: string; intro: string };
  /** In `heading`, {bands} and {states} are counted from the client list. `intro` is the link to /contact. */
  schools: { label: string; heading: string; intro: string };
};

export const aboutContent: AboutContent = {
  intro: {
    headline: 'About Bright Designs',
    subtitle: 'Brighton and Trevor started teaching together their freshman year of college and started writing music around the same time, mostly for fun.',
    story: [
      'A few small bands in South Carolina asked us for a show, and it kept going from there. Ryan marched drum corps with Trevor and coordinates our programs. Mark joined in 2026 to write drill and lead business development.',
      'None of us does this full time. Trevor writes software and Brighton sells real estate. We write shows for the love of the game, and we want to be the best at what we do. It also means we’re careful about how much we take on. We don’t try to write for a million schools.',
      'A student gets four marching band shows at most, and they remember every one. We can still tell you every show we marched in high school. That’s what student centered design means to us. We get one chance with those students, so it should be a show they’re proud to perform.',
      'We write like an author and an editor. One of us writes the first draft, the other tears it apart, and we swap from piece to piece. Two of us have been through your score before you ever see it.',
    ],
  },
  team: {
    label: 'Our team',
    heading: 'Most of the bands we write for have been with us four or five years.',
    intro: 'They tend to stick around. By the second year we’ve heard your students play and watched them rehearse, so we know what to write for them.',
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
    label: 'Bands we work with',
    heading: '{bands} bands in {states} states',
    intro: 'Ask if we have room for next season',
  },
};
