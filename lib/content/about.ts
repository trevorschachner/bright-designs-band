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
  /**
   * The quotes that rotate in the large block. `author` is a testimonial in
   * lib/data/testimonials.ts; `sentence` is which of its sentences to show (0 is the first).
   */
  pullQuotes: { author: string; sentence: number }[];
  colleagues: { heading: string; intro: string };
  /** In `body`, {bands} and {states} are counted from the client list. `intro` is the link to /contact. */
  schools: { label: string; heading: string; body: string; intro: string };
};

export const aboutContent: AboutContent = {
  intro: {
    headline: 'About Bright Designs',
    subtitle: 'Brighton and Trevor started teaching together their freshman year of college and started writing music around the same time, mostly for fun.',
    story: [
      'The first piece of ours we ever heard live was played by a drum corps. We wrote it in college, the Blue Stars performed it in 2017, and we got to hear it in person on tour in Texas. In 2026 we wrote the book for Arsenal Drum & Bugle Corps in El Paso.',
      'A few small bands in South Carolina asked us for a show, and it kept going from there.',
      'A student gets four marching band shows at most, and they remember every one. We can still tell you every show we marched in high school. That’s what student centered design means to us. We get one chance with those students, so it should be a show they’re proud to perform.',
      'We write like an author and an editor. One of us writes the first draft, the other tears it apart, and we swap from piece to piece. Two of us have been through your score before you ever see it.',
      'All of us have full-time jobs outside of band. Trevor writes software and Brighton sells real estate. We still do this because it’s fun, and we want to be the best at what we do. It also means we get to choose who we work with. We don’t try to write for a million schools.',
    ],
  },
  team: {
    label: 'Our team',
    heading: 'The people writing your show',
    intro: 'Brighton and Trevor write your wind book. Ryan marched drum corps with Trevor and coordinates our programs. Mark joined in 2026 to write drill. When somebody else writes your percussion, sound design or choreography, you’ll know their name. They’re listed below.',
    bioLabel: 'Read bio',
  },
  pullQuotes: [
    { author: 'Dr. Chris Lee', sentence: 0 },
    { author: 'Dillon Watkins', sentence: 2 },
    { author: 'Kolman McMurphy', sentence: 0 },
    { author: 'Jared Kaufman', sentence: 1 },
    { author: 'Tyler Vandermeer', sentence: 1 },
  ],
  colleagues: {
    heading: 'Colleagues',
    intro: 'These are the people we work with on percussion, sound design and guard choreography.',
  },
  schools: {
    label: 'Bands we work with',
    heading: 'Who we’ve written for',
    body: '{bands} bands, winter guards and drum corps in {states} states.',
    intro: 'Ask if we have room for next season',
  },
};
