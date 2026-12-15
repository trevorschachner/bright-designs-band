/**
 * Process page copy (/process): how a custom show goes, step by step. The step
 * names and their "You get" text come from the Services copy
 * (lib/content/services.ts), so the two pages cannot disagree. This file adds
 * what each step looks like up close.
 *
 * The page ends with the site-wide call to action.
 *
 * Words to keep: music before summer, drill before Labor Day. No reply times
 * and no other dates.
 */

import { servicesContent, type Cta } from './services';

/** One string per paragraph, by the step's name on /services. */
const DETAIL: Record<string, string[]> = {
  'First call': [
    'Use the contact form or send us an email to set one up. You don’t need a theme. Tell us how last season went, who’s graduating, and what your students already do well.',
    'After the call we send a few short forms for the details, like instrumentation, guard numbers, your circuit and your rehearsal calendar.',
  ],
  Agreement: [
    'We write down the services, what you’ll get and the date you’ll get it. Music and drill are separate, so if you already have a drill writer, drill isn’t in there.',
  ],
  'Concept and cut track': [
    'We bring playlists to the design calls and listen through them with you.',
    'When the music is picked, we splice recordings into one track at the length of the show. That’s the time to find out that the ballad is too long or the closer gets there too late, because nobody has written a note yet.',
  ],
  Drafts: [
    'We send each part of the book as we finish it. Play it for your staff. If the trumpets are too high for too long, or your best clarinet player has nothing to do, tell us and we’ll rewrite it.',
  ],
  Delivery: [
    'We send the wind book as a whole so the band can read it start to finish in one rehearsal. If something feels different with real students on the parts, we go back into the score.',
  ],
  'Rehearsal adjustments': [
    'Send us a video of a run, or have us on a call while you watch one. A soloist might need more counts to get to their spot. A hit might need to wait for the guard. We can change the music, the drill or both.',
  ],
};

export type ProcessPageStep = { name: string; detail: string[]; get: string };

const steps: ProcessPageStep[] = servicesContent.process.steps.map(({ name, get }) => {
  const detail = DETAIL[name];
  if (!detail) throw new Error(`lib/content/process.ts has no text for the step "${name}"`);
  // Links to a section of /services are written as #anchors there.
  return { name, detail, get: get.replace(/\]\(#/g, '](/services#') };
});

export const processContent = {
  hero: {
    headline: 'How a show comes together',
    body: 'Here’s what working with us on a custom show is like, from the first call to the end of your season.',
  },
  /** Screen-reader label for the list of steps. */
  stepsLabel: 'The design process, step by step',
  /** Label above each step's "You get" text. */
  getLabel: servicesContent.process.getPrefix,
  steps,
  footer: {
    label: 'More about working with us',
    links: [
      { label: 'Read the FAQ', href: '/faqs' },
      { label: 'See our services', href: '/services' },
    ] as Cta[],
  },
};
