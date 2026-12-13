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
  'First call':
    'Send the inquiry form or email us to set one up. On the call, and through a few short intake forms, we learn your band size, instrumentation, what your students play well, your circuit, your timeline and any theme ideas you already have.',
  Agreement:
    'We put the services, what we deliver and the delivery dates in writing before any work starts. Music and drill are separate services, so you only sign up for what you need.',
  'Concept and cut track':
    'We bring show ideas built around your students: parts that show off what they do well and give them something to grow into.',
  Drafts: 'Drafts arrive on the dates we agreed. You and your staff give feedback, and we revise.',
  Delivery:
    'You get the finished materials for what you ordered, such as scores, parts and audio, so rehearsals can start.',
  'Rehearsal adjustments': 'If something isn’t working on the field, tell us and we’ll adjust it with you.',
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
    body: 'This is the order we work in for a custom show, from the first call to the end of your season.',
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
