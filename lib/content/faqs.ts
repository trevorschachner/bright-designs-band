import { brand } from './brand'

/** Shared by /faqs, its FAQPage schema and /llms-full.txt. */
export type Faq = { question: string; answer: string }
export type FaqSection = { category: string; items: Faq[] }

export const FAQ_SECTIONS: FaqSection[] = [
  {
    category: 'Schedule and revisions',
    items: [
      {
        question: 'When will we get our music and drill?',
        answer: `Music before summer and drill before Labor Day. We put the dates in writing before we start. ${brand.timeliness}`,
      },
      {
        question: 'Who do I talk to about changes?',
        answer: 'You’ll talk directly with the people writing your show. Send us the measure number or drill set and tell us what’s happening in rehearsal.',
      },
      {
        question: 'Is there a limit on revisions?',
        answer: 'We don’t set a number of rounds. We send drafts as we write, so you can flag a range problem or ask for more time in a transition while we’re still working on the book.',
      },
      {
        question: 'Can we make changes once the band is on the field?',
        answer: 'Yes. If you send a video of a run, we can look at the music and drill together. Sometimes changing where a player stands helps more than changing the part.',
      },
    ],
  },
  {
    category: 'Catalog shows',
    items: [
      {
        question: 'Does a catalog show come with drill?',
        answer: 'No. You get the wind book, percussion book and sound design, with scores, parts, MP3s and XML files. We write drill separately for your band.',
      },
      {
        question: 'Can another band in our circuit play the same show?',
        answer: 'We reserve a catalog show for one band per circuit for the season. Send the show title and your circuit through the contact form so we can check availability.',
      },
      {
        question: 'Can I buy just one movement?',
        answer: 'Yes. Every arrangement is available on its own. We can also combine movements from different shows or write a new movement to go with one you like.',
      },
      {
        question: 'Will this work with our instrumentation?',
        answer: 'Send us the title and a breakdown by instrument. Knowing you have two trumpets and six mellophones tells us more about the balance than a total head count.',
      },
    ],
  },
  {
    category: 'Custom shows',
    items: [
      {
        question: 'Do we need a theme before the first call?',
        answer: 'No. Bring a rough roster, your rehearsal schedule and anything you’re already considering. A song your students love is enough to start the conversation.',
      },
      {
        question: 'Can our staff write part of the show?',
        answer: 'Yes. For example, your staff can write percussion while we write winds. We agree on who’s writing what and when each person needs the score.',
      },
      {
        question: 'What will my staff get for rehearsal?',
        answer: 'We send the full score, individual parts and recordings so your students can practice with the music. If we’re writing drill, we also send the drill files.',
      },
      {
        question: 'How do we hear the show before you write it?',
        answer: 'We put excerpts from recordings in show order. That’s the cut track. You can hear how the pieces fit and ask for changes before we start arranging.',
      },
      {
        question: 'Is custom music exclusive to our band?',
        answer: 'Yes. We write and reserve your custom music for your program.',
      },
    ],
  },
  {
    category: 'Working with us',
    items: [
      {
        question: 'How do I request a quote?',
        answer: 'Use the contact form. Include your band size, the services you need and any show titles you’re considering. It’s fine to leave the service boxes blank if you’re still deciding.',
      },
      {
        question: 'Can you coordinate the designers we already work with?',
        answer: 'Yes. We can lead the calls with your writers, set a schedule and work through how the staging fits the score.',
      },
      {
        question: 'Who handles music licensing?',
        answer: 'We can handle licensing or help your school do it. Tell us which pieces you’re considering and where you plan to compete.',
      },
      {
        question: 'Do you work with bands outside South Carolina?',
        answer: 'Yes. We work with directors across the country by video call and share scores, recordings and documents online.',
      },
      {
        question: 'Which circuits have you written for?',
        answer: 'We’ve written for groups that compete in Bands of America, WGI and state and regional circuits.',
      },
    ],
  },
]

export const FAQS = FAQ_SECTIONS.flatMap(section => section.items)

export const FAQ_PAGE = {
  headline: 'Frequently asked questions',
  body: 'Have a question about your band or a particular show?',
  ask: { label: 'Write to us.', href: '/contact' },
} as const
