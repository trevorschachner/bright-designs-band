/**
 * Process page copy (/process). This is the single place to edit Process copy.
 *
 * The six steps are the same six as "The design process" on /services, with
 * the same names in the same order. Each step's name, `what` and `get` come
 * from lib/content/services.ts (`process.steps`), so the two pages cannot
 * disagree; edit those there. This file adds `more`, the extra paragraph that
 * only this page shows, keyed by step name.
 *
 * The page ends with the site-wide call to action (components/layout/cta-section.tsx).
 *
 * Not here: the SEO title and description (the `metadata` export in
 * app/process/page.tsx).
 *
 * Markup, in `get` only: [words](/href) is a link. Nothing else is parsed.
 */

import { servicesContent, type Cta } from './services';

/** The extra paragraph for each step, by the step's name on /services. */
const MORE: Record<string, string> = {
  'First call': 'A rough instrumentation list helps. Tell us if you’re graduating most of the low brass or have a clarinet player you’d like to feature.',
  Agreement: 'If your staff is writing percussion, for example, we’ll work back from when they need the wind score.',
  'Concept and cut track': 'Listen all the way through once. Does the opener take too long to get to the first hit? Would you give the ballad another phrase?',
  Drafts: 'A measure number helps. If the lead trumpet part sits too high for too long, tell us where your students start to tire.',
  Delivery: 'Let us know how the first read goes. A balance issue you hear with the whole band in the room can be hard to pick out on a recording.',
  'Rehearsal adjustments': 'If a soloist is still moving when they need to breathe, we can look at the set before the entrance and give them more time.',
};

export type ProcessPageStep = { name: string; what: string; more: string; get: string };

const steps: ProcessPageStep[] = servicesContent.process.steps.map((step) => {
  const more = MORE[step.name];
  if (!more) throw new Error(`lib/content/process.ts has no text for the step "${step.name}"`);
  // Links to a section of /services are written as #anchors there.
  return { ...step, more, get: step.get.replace(/\]\(#/g, '](/services#') };
});

export const processContent = {
  hero: {
    headline: 'How a show comes together',
    body: 'A call every week or two while the show takes shape, with the people writing it. Music before summer, drill before Labor Day.',
  },
  /** Screen-reader label for the list of steps. */
  stepsLabel: 'The design process, step by step',
  /** Label above each step's "You get" text. */
  getLabel: servicesContent.process.getPrefix,
  steps,
  footer: {
    label: 'More about working with us',
    links: [
      { label: 'Read the FAQs', href: '/faqs' },
      { label: 'See our services', href: '/services' },
    ] as Cta[],
  },
};
