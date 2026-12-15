/**
 * Services page copy (/services). This is the single place to edit Services
 * copy. Sections appear below in the order they appear on the page:
 *
 *   hero (with a menu of every service) → music → visual → coordination and
 *   judging → process → files → testimonials
 *
 * The page ends with the site-wide call to action (components/layout/cta-section.tsx).
 * `shows` at the bottom is the show art the page uses (title, slug, image).
 *
 * Not here: testimonial text (lib/data/testimonials.ts; this file only picks
 * which ones to quote and which words to highlight) and the SEO title and
 * description (the `metadata` export in app/services/page.tsx).
 *
 * Markup, in strings marked "rich":
 *   **words**          emphasis
 *   [words](/href)     a link (site paths, or #anchors on this page)
 * Nothing else is parsed.
 *
 * Show references are slugs; each must exist in `shows` below. Service ids are
 * the anchors of the services, e.g. /services#drill.
 */

export type Cta = { label: string; href: string };

export type ServiceId =
  | 'custom-music'
  | 'build-your-own'
  | 'resale'
  | 'drill'
  | 'choreography'
  | 'aesthetic'
  | 'coordination'
  | 'judging';

/** One of the three ways to get music. The three are shown side by side, row for row. */
export type Way = {
  id: ServiceId;
  name: string;
  /** One line, for lists of services elsewhere. */
  short: string;
  summary: string;
  /** Answers to the questions in `music.questions`, in the same order. */
  answers: string[];
  cta: Cta;
  /** One show's art, or several shown as slices of one picture. */
  art: string[];
};

export type ServiceRow = {
  id: ServiceId;
  name: string;
  short: string;
  how: string;
  /** The show whose art sits beside the text. */
  show: string;
};

/** A service that is its own group (coordination, judging). */
export type SingleService = {
  id: ServiceId;
  heading: string;
  short: string;
  intro: string;
  cta: Cta;
};

export type ProcessStep = { name: string; what: string; get: string };

export type QuoteChoice = {
  /** Author of a testimonial in lib/data/testimonials.ts. */
  author: string;
  /** Sentence to start quoting from, 0-based. Defaults to 0 (the start). */
  from?: number;
  /** How many sentences of the testimonial to quote. */
  sentences: number;
  /** Words within the quoted text to highlight. Must appear exactly. */
  highlight: string;
};

export type ShowArt = { title: string; image: string };

export type ServicesContent = {
  hero: { headline: string; body: string; primary: Cta; secondary: Cta };
  /** Screen-reader label for the menu of every service. */
  menuLabel: string;
  music: { heading: string; intro: string; questions: string[]; paths: Way[] };
  visual: { heading: string; intro: string; rows: ServiceRow[] };
  coordination: SingleService;
  judging: SingleService;
  process: {
    heading: string;
    intro: string;
    columns: { step: string; what: string; get: string };
    /** Label above the "You get" text on phones, where the table stacks. */
    getPrefix: string;
    /** `get` is rich (it may link to #files). */
    steps: ProcessStep[];
    /** `label` sits before the links. */
    footer: { label: string; links: Cta[] };
  };
  files: { heading: string; intro: string; items: { label: string; detail: string }[] };
  testimonials: {
    /** Screen-reader label for the section (it has no visible heading). */
    label: string;
    quotes: QuoteChoice[];
  };
  /** Alt text for show art; {title} is replaced with the show title. */
  showAlt: string;
  shows: Record<string, ShowArt>;
};

const ART = 'https://yibokqolsyxosftcupgz.supabase.co/storage/v1/object/public/Bright%20Designs/files/shows';

export const servicesContent: ServicesContent = {
  hero: {
    headline: 'Marching band design services',
    body: 'Some bands hire us for the whole show. Some already have a drill writer or a percussion writer and need us for the rest. Either way you get music before summer and drill before Labor Day.',
    primary: { label: 'Request a call', href: '/contact' },
    secondary: { label: 'Browse the catalog', href: '/shows' },
  },

  menuLabel: 'All services',

  music: {
    heading: 'Music',
    intro: 'There are three ways to get a book from us. The difference is how much of it is new.',
    questions: ['What you get', 'What we can change', 'Who else can play it'],
    paths: [
      {
        id: 'custom-music',
        name: 'Custom music',
        short: 'A new book written for your band.',
        summary: 'We write a new book for the students you have this year.',
        answers: [
          'Winds, percussion and sound design, or just the part your staff isn’t writing.',
          'Anything. You see drafts as we write, and we keep revising until it works for your band.',
          'Nobody. The music is yours.',
        ],
        cta: { label: 'Ask about custom music', href: '/contact?interest=Custom%20music' },
        art: ['the-night-circus'],
      },
      {
        id: 'build-your-own',
        name: 'Build your own show',
        short: 'Pick movements from our library and we make them one show.',
        summary: 'You like the opener from one show and the ballad from another. We make them one show for your band.',
        answers: [
          'The movements you picked, reworked so they belong together.',
          'We can write a new movement or two if the show needs it.',
          'Ask us about the movements you want. We’ll tell you who has played them.',
        ],
        cta: { label: 'Ask about building a show', href: '/contact?interest=Build%20your%20own%20show' },
        art: ['concrete-canvas', 'snow-angels', 'ignite'],
      },
      {
        id: 'resale',
        name: 'Full show resale',
        short: 'A finished show from our catalog, with winds, percussion and sound design.',
        summary: 'The show is already written, so you can hear all of it before you decide.',
        answers: [
          'Wind book, percussion book and sound design, as scores, parts, MP3s and XML files.',
          'Want a different ballad? That’s a build your own show. Tell us which one you’d swap.',
          'No one else in your circuit that season.',
        ],
        cta: { label: 'Listen to the catalog', href: '/shows' },
        art: ['fast-lane'],
      },
    ],
  },

  visual: {
    heading: 'Visual design',
    intro: 'Drill, choreography and the look of the show are separate services. Catalog shows don’t come with drill, because we write it for the number of students you have.',
    rows: [
      {
        id: 'drill',
        name: 'Custom drill',
        short: 'Drill and staging written for your music and your band.',
        how: 'We go through the score letter by letter and decide who the audience should be looking at. If a soloist comes in at letter D, we start getting them out of the form at C.',
        show: 'mechanica',
      },
      {
        id: 'choreography',
        name: 'Choreography',
        short: 'For winds, color guard or both.',
        how: 'We write to the counts in the book, then check the drill to see how much room the winds and guard have in each set.',
        show: 'bewitched',
      },
      {
        id: 'aesthetic',
        name: 'Aesthetic design',
        short: 'Uniforms, flags, props and floors.',
        how: 'You might only need a flag. You might want the uniforms, props and floor to match it. We start from the idea of the show and design as much of it as you need.',
        show: 'art-shaped-box',
      },
    ],
  },

  coordination: {
    id: 'coordination',
    heading: 'Program coordination',
    short: 'One person keeping the whole design team on schedule.',
    intro: 'We set the schedule, run a design call every week or two while the ideas come together, and stay the one person you have to call. Your designers can be ours, yours or a mix.',
    cta: { label: 'Ask about coordination', href: '/contact?interest=Program%20coordination' },
  },

  judging: {
    id: 'judging',
    heading: 'Judging',
    short: 'We judge marching band competitions.',
    intro: 'Hosting a competition? Send us the date, the location and the captions you need to fill.',
    cta: { label: 'Ask about judging', href: '/contact?interest=Judging' },
  },

  process: {
    heading: 'How a custom show goes',
    intro: 'You talk to the people writing your show the whole way through.',
    columns: { step: 'Step', what: 'What happens', get: 'You get' },
    getPrefix: 'You get',
    steps: [
      {
        name: 'First call',
        what: 'You tell us about last season, who’s coming back and what you’d like to try.',
        get: 'A starting point: instrumentation, difficulty and who might get a solo.',
      },
      {
        name: 'Agreement',
        what: 'We settle what we’re writing and when you need it.',
        get: 'The services and delivery dates in writing.',
      },
      {
        name: 'Concept and cut track',
        what: 'We bring playlists to the design calls. When the music is picked, we splice it into one track so everyone can hear the pacing.',
        get: 'A cut track to approve before we write the book.',
      },
      {
        name: 'Drafts',
        what: 'We send the book as we write it. You tell us what needs another pass.',
        get: 'Drafts you can listen to and mark up.',
      },
      {
        name: 'Delivery',
        what: 'The whole wind book comes together, so the band can read it in one rehearsal.',
        get: '[Your files](#files): music before summer, drill before Labor Day.',
      },
      {
        name: 'Rehearsal adjustments',
        what: 'Once it’s on the field, we watch a run with you and talk about what to fix.',
        get: 'Edits to the music, pacing or staging.',
      },
    ],
    footer: {
      label: 'Want more detail?',
      links: [
        { label: 'Read the full process', href: '/process' },
        { label: 'Read the FAQ', href: '/faqs' },
      ],
    },
  },

  files: {
    heading: 'What we send',
    intro: 'For a full show with music and drill.',
    items: [
      { label: 'Scores', detail: 'Full wind and percussion scores.' },
      { label: 'Parts', detail: 'One for each instrument in the book.' },
      { label: 'Recordings', detail: 'Audio your students can practice with.' },
      { label: 'Drill files', detail: 'The full drill, set by set.' },
    ],
  },

  testimonials: {
    label: 'Director testimonials',
    quotes: [
      { author: 'Tyler Vandermeer', sentences: 2, highlight: 'they work hard to write to the needs of your program' },
      { author: 'Kolman McMurphy', sentences: 1, highlight: 'achievable and engaging' },
    ],
  },

  showAlt: '{title} show art',

  shows: {
    'art-shaped-box': { title: 'Art-Shaped Box', image: `${ART}/79/image/e19f56a9-4829-4416-b729-f8af3aa2fa92.jpg` },
    bewitched: { title: 'beWITCHed', image: `${ART}/77/image/326ad8fd-11ac-4477-a0ba-2317c1b7c1cb.jpg` },
    'concrete-canvas': { title: 'Concrete Canvas', image: `${ART}/76/image/336b281a-dff8-4f7c-9bb2-0168db85767a.jpg` },
    'fast-lane': { title: 'Fast Lane', image: `${ART}/81/image/68d9ceaf-9fe9-4969-9a7c-0a5fe09307bc.jpg` },
    ignite: { title: 'Ignite', image: `${ART}/66/image/0bedb39e-9d6a-4e36-bb0c-f7d1fee79715.jpg` },
    mechanica: { title: 'Mechanica', image: `${ART}/70/image/69226c27-44e0-440b-a345-6f26393aa017.jpg` },
    'snow-angels': { title: 'Snow Angels', image: `${ART}/74/image/7c05c1a4-0339-42ac-a17a-a3c61acd6cbd.jpg` },
    'the-night-circus': { title: 'The Night Circus', image: `${ART}/73/image/9df5a7b3-1f37-4dc9-a083-048260e9946b.jpg` },
  },
};
