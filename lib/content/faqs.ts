/**
 * The FAQ copy, in one place: `/faqs` renders it, its FAQPage schema is built
 * from it, and `/llms-full.txt` publishes it. Edit the copy here only.
 */

export type Faq = { question: string; answer: string }
export type FaqSection = { category: string; items: Faq[] }

export const FAQ_SECTIONS: FaqSection[] = [
  {
    category: 'Getting started',
    items: [
      {
        question: 'How do I get started with Bright Designs?',
        answer: 'The easiest way is to fill out our contact form or reach out directly. We use organized intake forms and documents to walk you through everything we need — you don\'t have to figure it out on your own. We\'ll gather information about your band size, skill level, timeline, competitive goals, and any theme ideas before we dive in.',
      },
      {
        question: 'What information do you need to design a custom show?',
        answer: 'We start with a detailed intake — band size, instrumentation, skill level, competitive circuit, season timeline, budget range, and any theme or concept ideas you already have. Don\'t worry if you\'re not sure about all of it yet; we help you work through it with guiding documents and a consultation call.',
      },
      {
        question: 'Do you work with bands outside South Carolina?',
        answer: 'Yes. Most of our work happens remotely through video calls, shared documents, and audio and score deliveries.',
      },
    ],
  },
  {
    category: 'Shows and design',
    items: [
      {
        question: 'How long does a custom show take?',
        answer: 'Typically 6–12 weeks depending on scope and your timeline. Full custom productions with multiple movements take longer than a single arrangement. We\'ll set clear milestones and delivery dates upfront so you always know what\'s coming and when.',
      },
      {
        question: 'Can you adapt shows for different ensemble sizes?',
        answer: 'Yes. We write to your instrumentation and the level your students play at, whether that\'s a small band or a large program.',
      },
      {
        question: 'Can we buy a show or arrangement from your site?',
        answer: 'Yes. Every show and every arrangement on our site is for sale. You can buy a full show as it is on the site, or build your own show: pick movements from different shows and we rework them into one show for your band, with a new movement or two if the show needs it. Talk to us and we\'ll help you pick.',
      },
      {
        question: 'Do you sell box shows, or only custom shows?',
        answer: 'Both. Directors call them box shows, stock shows or package shows; we call it full show resale. Every show in our catalog was written for a real band and is for sale with its wind book, percussion book and sound design. If you want music nobody else has, we write custom music for your band instead.',
      },
      {
        question: 'Does a catalog show come with drill?',
        answer: 'No. A catalog show is the music: the wind book, the percussion book and the sound design, delivered as scores, parts, MP3s and XML files. Drill depends on how many students you have and what they march well, so we write it new for each band. Custom drill is a separate service.',
      },
      {
        question: 'Can multiple bands perform the same catalog show?',
        answer: 'Custom shows are always exclusive to your program. For catalog shows, we ensure regional exclusivity so you won\'t compete against another band performing the same production in your circuit.',
      },
    ],
  },
  {
    category: 'Process and revisions',
    items: [
      {
        question: 'When will we get our music and drill?',
        answer: 'Music is delivered before summer and drill before Labor Day. We put the delivery dates in writing before any work starts. We pride ourselves on our timeliness and responsiveness. You don\'t have to worry about another designer ghosting you.',
      },
      {
        question: 'What does the design process look like?',
        answer: 'We start with a consultation, then contracts, then concept development. From there we move into design drafts with regular delivery checkpoints. You give feedback at each checkpoint. We finish with final materials and stay available for support all season.',
      },
      {
        question: 'How many rounds of revisions are included?',
        answer: 'We work collaboratively throughout the process, so revisions aren\'t limited to a set number of "rounds." We deliver drafts, collect your feedback, and keep refining until it\'s right. Clear communication at each stage means we rarely have to go back to square one.',
      },
      {
        question: 'What if we need changes mid-season?',
        answer: 'We support you throughout the season. If something isn\'t working on the field, reach out and we\'ll work through it with you — whether that\'s a musical adjustment, pacing change, or a staging fix.',
      },
    ],
  },
  {
    category: 'Music and licensing',
    items: [
      {
        question: 'Do you handle music licensing, or does the band need to do that?',
        answer: 'We can handle it for you, or guide you through doing it yourself — whichever you prefer. Licensing requirements vary by circuit (BOA, WGI, state associations all have different rules), and we\'re familiar with what each requires.',
      },
      {
        question: 'What formats do you deliver?',
        answer: 'It depends on what\'s ordered. A full custom show typically includes scores, individual parts, audio recordings, and drill files. We\'ll confirm exactly what\'s included in your package upfront.',
      },
      {
        question: 'Do you provide rehearsal resources?',
        answer: 'Yes. Scores, parts, and audio are included as needed. We want your students to be prepared, so we provide materials that are clear and teachable from day one.',
      },
    ],
  },
  {
    category: 'Pricing and availability',
    items: [
      {
        question: 'How much does a show cost?',
        answer: 'We don\'t list prices. It depends on how you buy (custom music, a show built from our library, or a complete show from the catalog), your band size, and what services you need. Reach out and we\'ll put together a quote that fits your budget.',
      },
      {
        question: 'What competitive circuits do you have experience with?',
        answer: 'We\'ve written for bands in BOA, WGI, and state and regional associations, from local festivals up to national championships.',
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
  body: 'Common questions from directors. Don’t see yours?',
  ask: { label: 'Ask us directly.', href: '/contact' },
} as const
