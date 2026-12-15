/**
 * The FAQ copy, in one place: `/faqs` renders it, its FAQPage schema is built
 * from it, and `/llms-full.txt` publishes it. Edit the copy here only.
 */

import { brand } from './brand'

export type Faq = { question: string; answer: string }
export type FaqSection = { category: string; items: Faq[] }

export const FAQ_SECTIONS: FaqSection[] = [
  {
    category: 'Timing and communication',
    items: [
      {
        question: 'When will we get our music and drill?',
        answer: `Music before summer, drill before Labor Day. Your dates go in the agreement before we start writing. ${brand.timeliness}`,
      },
      {
        question: 'Who will we be talking to?',
        answer: 'The people writing your show. If you have a question about a trumpet part, you ask the person who wrote it.',
      },
      {
        question: 'When should we get started?',
        answer: 'Winter is best for a custom show, because the concept and the cut track need to be settled before we write the book. A catalog show is already written, so it can start later.',
      },
      {
        question: 'Do you work with bands outside South Carolina?',
        answer: 'Yes. We’ve written for bands in Georgia, North Carolina, Colorado, Arkansas, Alabama, Texas and Kansas. We meet by video call and send everything online.',
      },
    ],
  },
  {
    category: 'Buying from the catalog',
    items: [
      {
        question: 'Can we buy a show or arrangement from your site?',
        answer: 'Yes, all of them. You can buy a whole show, buy one arrangement, or pick movements from a few different shows and have us make them into one.',
      },
      {
        question: 'Do you sell box shows?',
        answer: 'Yes. You might call them box shows, stock shows or package shows. We call it full show resale. Every show in the catalog was written for a real band first, and you can listen to it on its page.',
      },
      {
        question: 'Does a catalog show come with drill?',
        answer: 'No. A catalog show is the wind book, percussion book and sound design, sent as scores, parts, MP3s and XML files. Drill depends on how many students you have, so we write it new for each band as a separate service.',
      },
      {
        question: 'Can multiple bands perform the same catalog show?',
        answer: 'Not in your circuit. We hold a catalog show for one band per circuit each season. Tell us your circuit when you ask and we’ll check that the show is open.',
      },
      {
        question: 'Will a catalog show work for our instrumentation?',
        answer: 'Send us your numbers by instrument and the show you like. We’ll tell you if it’s a good fit and what we’d need to move around.',
      },
    ],
  },
  {
    category: 'Custom shows',
    items: [
      {
        question: 'Do we need a theme before we call?',
        answer: 'No. One piece of music or a soloist you want to feature is enough to start with. If you have nothing yet, we’ll bring ideas to the first design call.',
      },
      {
        question: 'What do you need to know about our band?',
        answer: 'Your instrumentation, what your students play and march well, your circuit, and when you want the music in their hands. If you know who’s graduating, tell us that too.',
      },
      {
        question: 'Can our staff write part of it?',
        answer: 'Yes. If you already have a percussion writer or a drill writer, keep them. We’ll write the rest and work to a schedule that gets each of them the score in time.',
      },
      {
        question: 'How many rounds of revisions do we get?',
        answer: 'We don’t count rounds. We send drafts as we write them, you tell us what isn’t working, and we fix it.',
      },
      {
        question: 'What if something isn’t working in the middle of the season?',
        answer: 'Send us a video of a run. Sometimes the fix is a part, sometimes it’s a few more counts in a transition, and it’s easier to tell when we can see it.',
      },
      {
        question: 'Is a custom show exclusive to us?',
        answer: 'Yes. Custom music is written for your program and stays with your program.',
      },
    ],
  },
  {
    category: 'Licensing and cost',
    items: [
      {
        question: 'Do you handle music licensing?',
        answer: 'We can do it for you or walk you through it. BOA, WGI and the state associations each have their own rules, and we’ll tell you what yours asks for.',
      },
      {
        question: 'How much does a show cost?',
        answer: 'It depends on the size of your band, what you need written and whether you start from the catalog. Tell us about your band on the contact form and we’ll send a quote.',
      },
      {
        question: 'Which circuits have you written for?',
        answer: 'Bands of America, WGI, and state and regional circuits.',
      },
    ],
  },
]

/** Every FAQ in page order, for the FAQPage schema and llms-full.txt. */
export const FAQS: Faq[] = FAQ_SECTIONS.flatMap((section) => section.items)

/**
 * The heading and lead of the /faqs page. `body` is followed by the link
 * `ask`. The page ends with the site-wide call to action.
 */
export const FAQ_PAGE = {
  headline: 'Frequently asked questions',
  body: 'What directors usually ask us before they hire us. If yours isn’t here,',
  ask: { label: 'send it to us.', href: '/contact' },
} as const
