/**
 * Services page copy (/services). This is the single place to edit Services
 * copy. Sections appear below in the order they appear on the page:
 *
 *   hero → services → ways → process → season → inbox → support →
 *   testimonials → posterWall → contact
 *
 * followed by `shows`, the show art the page uses (title, slug, image).
 *
 * Not here: testimonial text (lib/data/testimonials.ts; this file only picks
 * which ones to quote and which words to highlight) and the SEO title and
 * description (the `metadata` export in app/services/page.tsx).
 *
 * Markup, in strings marked "rich":
 *   **words**          emphasis (colored in headings, bold in lists)
 *   [words](/href)     a link (site paths, or #anchors on this page)
 * Nothing else is parsed. Non-breaking spaces ( ) keep a phrase on one line.
 *
 * Show references (`show: '...'`) are slugs; each must exist in `shows` below.
 * Service ids (`service: '...'`) are the anchors of the rows in `services`.
 */

export type Cta = { label: string; href: string };

export type ServiceId = 'design' | 'music' | 'visual' | 'choreo' | 'coordination' | 'support';
export type DrillDiagram = 'arc' | 'diagonal' | 'choreo' | 'leader' | 'judge';

/** One labeled row of a path's fact list. `value` is rich; an array renders as a bulleted list. */
export type WayFact = { label: string; value: string | string[] };

/** A show image with a caption underneath. `caption` is rich. */
export type CaptionedShow = { show: string; caption: string };

export type Way = {
  /** Anchor id, e.g. /services#custom. */
  id: string;
  name: string;
  /** How many of the six dots are filled: 6 all new music, 0 none. */
  newMusicDots: number;
  /** Screen-reader text for the dots graphic. */
  dotsLabel: string;
  summary: string;
  facts: WayFact[];
  cta: Cta;
  /** Primary button style (yellow) or outline. */
  ctaStyle: 'primary' | 'outline';
  art: {
    main: CaptionedShow;
    /** Two smaller shows under the main one… */
    row?: [CaptionedShow, CaptionedShow];
    /** …or a "build your own" mix of three. */
    mix?: { label: string; items: [CaptionedShow, CaptionedShow, CaptionedShow]; note: string };
  };
};

export type TimelineStop = {
  id: string;
  label: string;
  /** Small line above a milestone, e.g. "Drill by". */
  kicker?: string;
  kind: 'stop' | 'milestone' | 'end';
};

export type TimelineBar = {
  service: ServiceId;
  label: string;
  /** Small text at the right end of the bar (desktop only). */
  note?: string;
  /** Stop ids where the bar starts and ends (inclusive). */
  from: string;
  to: string;
  tone: 'outline' | 'lampshade' | 'sky' | 'white' | 'deep';
};

export type ServiceTile =
  | { kind: 'show'; show: string }
  | { kind: 'drill'; diagram: DrillDiagram; caption: string };

export type ServiceRow = {
  id: ServiceId;
  name: string;
  when: string;
  writes: string[];
  /** Rich. */
  how: string;
  tile: ServiceTile;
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
  hero: {
    /** Rich. The page's only h1. Emphasis is colored. */
    headline: string;
    body: string;
    primary: Cta;
    secondary: Cta;
  };
  services: {
    heading: string;
    intro: string;
    columns: { service: string; writes: string; how: string };
    rows: ServiceRow[];
  };
  ways: {
    heading: string;
    intro: string;
    legend: { newMusic: string; existing: string };
    paths: Way[];
  };
  process: {
    heading: string;
    intro: string;
    columns: { step: string; what: string; get: string };
    /** Label above the "You get" text on phones, where the table stacks. */
    getPrefix: string;
    /** `get` is rich (it may link to #inbox). */
    steps: ProcessStep[];
    /** `label` sits before the links. */
    footer: { label: string; links: Cta[] };
  };
  season: {
    heading: string;
    /** Rich. */
    intro: string;
    stops: TimelineStop[];
    bars: TimelineBar[];
    /** Phone layout: follows the linked name of any bar that spans the whole line. */
    wholeLineNote: string;
    /** Screen-reader label for the list of bars on wide screens. */
    barsLabel: string;
  };
  inbox: {
    heading: string;
    intro: string;
    items: { label: string; detail: string }[];
    /** Labels drawn on the decorative stack of files (hidden from screen readers). */
    packet: {
      drill: string;
      audio: string;
      parts: { title: string; subtitle: string; tag: string };
      score: { title: string; subtitle: string; kicker: string; tag: string };
    };
  };
  support: {
    heading: string;
    intro: string;
    tileCaption: string;
    items: { name: string; detail: string }[];
    cta: Cta;
  };
  testimonials: {
    /** Screen-reader label for the section (it has no visible heading). */
    label: string;
    quotes: QuoteChoice[];
  };
  posterWall: {
    heading: string;
    cta: Cta;
    /** Show slugs, in order. Phones show the first eight. */
    shows: string[];
  };
  contact: {
    /** Rich. Emphasis is colored. */
    heading: string;
    body: string;
    cta: Cta;
  };
  /** Alt text for show art; {title} is replaced with the show title. */
  showAlt: string;
  shows: Record<string, ShowArt>;
};

const ART = 'https://yibokqolsyxosftcupgz.supabase.co/storage/v1/object/public/Bright%20Designs/files/shows';

export const servicesContent: ServicesContent = {
  hero: {
    headline: 'Marching band show design',
    body: 'We write music and drill for competitive high school marching bands. We answer messages promptly and deliver on the dates we agree to. We finish the full show before summer, including music and drill.',
    primary: { label: 'Request a call', href: '/contact' },
    secondary: { label: 'Browse the catalog', href: '/shows' },
  },

  services: {
    heading: 'Show design services',
    intro:
      'Music and drill are separate services. We can also help with choreography or coordinate the design team if your staff is already handling part of the show.',
    columns: { service: 'Service', writes: 'What you get', how: 'How we work' },
    rows: [
      {
        id: 'design',
        name: 'Full show design',
        when: 'Concept and storyboard',
        writes: ['Show concept', 'Storyboard', 'Music, visual design, choreography and coordination'],
        how: 'We bring a few ideas to the first design calls and storyboard the one we settle on. The visual designer joins us so we can talk through what the biggest musical moments might look like on the field.',
        tile: { kind: 'show', show: 'art-shaped-box' },
      },
      {
        id: 'music',
        name: 'Music arranging',
        when: 'Winds and percussion',
        writes: ['Wind book', 'Percussion book', 'Sound design and electronics'],
        how: 'Trevor and Brighton both go through every piece in the wind book. One writes the draft and the other reads it. We talk about who can carry a solo before we write one.',
        tile: { kind: 'drill', diagram: 'arc', caption: 'Hornline arc at the front of the field' },
      },
      {
        id: 'visual',
        name: 'Drill and staging',
        when: 'Sets and transitions',
        writes: ['Drill', 'Staging'],
        how: 'Ryan goes through the score letter by letter to work out what the audience should be looking at. He plans how a soloist gets out of the form before their entrance.',
        tile: { kind: 'drill', diagram: 'diagonal', caption: 'Diagonal into a company front' },
      },
      {
        id: 'choreo',
        name: 'Wind and guard choreography',
        when: 'Alongside drill',
        writes: ['Wind choreography', 'Guard choreography'],
        how: 'We write movement to the counts in the book. We look at the drill to see how much room the guard and winds have to move in each set.',
        tile: { kind: 'drill', diagram: 'choreo', caption: 'Guard in yellow around the winds' },
      },
      {
        id: 'coordination',
        name: 'Design team coordination',
        when: 'First call to last show',
        writes: ['One point of contact', 'A schedule for the season'],
        how: 'One person keeps the director and writers up to date. While we’re settling on ideas, we get the team on a call every week or two.',
        tile: { kind: 'drill', diagram: 'leader', caption: 'One contact for the design team' },
      },
    ],
  },

  ways: {
    heading: 'Custom and catalog shows',
    intro: 'For the music, we can write a new book, mix a few new pieces with catalog arrangements or work from the catalog.',
    legend: { newMusic: 'New music', existing: 'Catalog music' },
    paths: [
      {
        id: 'custom',
        name: 'Full custom',
        newMusicDots: 6,
        dotsLabel: 'When music is included, every piece is written for your band',
        summary: 'We can design the whole show, write just the music or write just the drill.',
        facts: [
          {
            label: 'Whole-show option',
            value: [
              'Show concept and storyboard',
              'Wind and percussion books written for your band',
              'Sound design and electronics',
              'Drill, choreography and visual coordination',
              'Consultation through the season',
            ],
          },
          { label: 'Timing', value: 'Usually 6–12 weeks, depending on what we’re writing.' },
          { label: 'Revisions', value: 'We keep editing the music and drill until they work for your band.' },
          { label: 'Exclusivity', value: 'Only your program gets this show.' },
        ],
        cta: { label: 'Ask about a custom show', href: '/contact?type=custom' },
        ctaStyle: 'primary',
        art: {
          main: { show: 'the-night-circus', caption: '[The Night Circus](/shows/the-night-circus)' },
          row: [
            { show: 'gargoyle', caption: '[Gargoyle](/shows/gargoyle)' },
            { show: 'worlds-apart', caption: '[Worlds Apart](/shows/worlds-apart)' },
          ],
        },
      },
      {
        id: 'partial',
        name: 'Partial custom music',
        newMusicDots: 2,
        dotsLabel: 'Music only, with new pieces and catalog arrangements',
        summary: 'We write a few new pieces and fill out the book with catalog arrangements.',
        facts: [
          {
            label: 'You receive',
            value: [
              'New pieces scored for the band’s instrumentation',
              'Catalog arrangements for the rest of the music',
            ],
          },
        ],
        cta: { label: 'Ask about partial custom music', href: '/contact?type=partial' },
        ctaStyle: 'outline',
        art: {
          main: {
            show: 'hive-mind',
            caption: '[Hive Mind](/shows/hive-mind) is an example of a book we could write new pieces around.',
          },
          row: [
            { show: 'mechanica', caption: '[Mechanica](/shows/mechanica)' },
            { show: 'second-nature', caption: '[Second Nature](/shows/second-nature)' },
          ],
        },
      },
      {
        id: 'catalog',
        name: 'Catalog shows',
        newMusicDots: 0,
        dotsLabel: 'Music from the catalog',
        summary: 'Every box show in the catalog started as a show we wrote for a band.',
        facts: [
          {
            label: 'Two options',
            value: ['A complete show as written.', 'A show assembled from catalog movements.'],
          },
          { label: 'You receive', value: 'Scores, parts, MP3s and XML files.' },
          { label: 'Exclusivity', value: 'We reserve the show for your band in your circuit.' },
        ],
        cta: { label: 'Browse the catalog', href: '/shows' },
        ctaStyle: 'outline',
        art: {
          main: { show: 'fast-lane', caption: '[Fast Lane](/shows/fast-lane) as written' },
          mix: {
            label: 'Example of a show assembled from catalog movements',
            items: [
              { show: 'concrete-canvas', caption: 'A movement from [Concrete Canvas](/shows/concrete-canvas)' },
              { show: 'snow-angels', caption: 'A movement from [Snow Angels](/shows/snow-angels)' },
              { show: 'ignite', caption: 'A movement from [Ignite](/shows/ignite)' },
            ],
            note: 'Each movement comes from a different book.',
          },
        },
      },
    ],
  },

  process: {
    heading: 'The design process',
    intro:
      'We talk through the music and staging with the director while there’s still time to change them. Sometimes that means taking a trumpet part down or giving a soloist more counts to get out of the form.',
    columns: { step: 'Step', what: 'What happens', get: 'You get' },
    getPrefix: 'You get',
    steps: [
      {
        name: 'First call',
        what: 'We talk about last season, who’s coming back and where you want to take the band.',
        get: 'A starting point for the book, including instrumentation, difficulty and possible soloists.',
      },
      {
        name: 'Agreement',
        what: 'We agree on what we’re writing and when you need it.',
        get: 'A written agreement and delivery schedule.',
      },
      {
        name: 'Concept and cut track',
        what: 'We bring playlists to the design calls. Once we’ve picked the music, we splice it into a cut track and listen to the pacing before we start writing the book.',
        get: 'A cut track to listen through and approve.',
      },
      {
        name: 'Drafts',
        what: 'We send drafts as we write them and talk through what needs another pass.',
        get: 'Drafts you can hear and mark up as the book takes shape.',
      },
      {
        name: 'Delivery',
        what: 'We send the whole wind book so the band can read it together. If something feels different with students playing it, we can go back into the score.',
        get: '[Scores, parts, audio and drill files](#inbox-h) on your delivery schedule.',
      },
      {
        name: 'Rehearsal adjustments',
        what: 'Once the band is on the field, we can watch a run and talk about what needs to change.',
        get: 'Edits to the music, pacing or staging.',
      },
    ],
    footer: {
      label: 'More about the design process',
      links: [
        { label: 'Read the full process', href: '/process' },
        { label: 'Read the FAQ', href: '/faqs' },
      ],
    },
  },

  season: {
    heading: 'Season schedule',
    intro: 'We work backward from the first read-through and the first drill rehearsal when we set the schedule.',
    stops: [
      { id: 'first-call', label: 'First call', kind: 'stop' },
      { id: 'contracts', label: 'Agreement', kind: 'stop' },
      { id: 'concepts', label: 'Concepts', kind: 'stop' },
      { id: 'drafts', label: 'Drafts', kind: 'stop' },
      { id: 'music', label: 'Wind book', kind: 'stop' },
      { id: 'drill', label: 'Drill files', kind: 'stop' },
      { id: 'season', label: 'Rehearsals', kind: 'stop' },
      { id: 'championships', label: 'Championships', kind: 'end' },
    ],
    bars: [
      { service: 'coordination', label: 'Design coordination', note: 'First call to last show', from: 'first-call', to: 'championships', tone: 'outline' },
      { service: 'design', label: 'Custom show design', from: 'concepts', to: 'drafts', tone: 'lampshade' },
      { service: 'music', label: 'Music arranging', from: 'drafts', to: 'music', tone: 'sky' },
      { service: 'visual', label: 'Drill and staging', from: 'music', to: 'drill', tone: 'white' },
      { service: 'choreo', label: 'Choreography', from: 'music', to: 'drill', tone: 'deep' },
      { service: 'support', label: 'Show support', from: 'season', to: 'championships', tone: 'deep' },
    ],
    wholeLineNote: 'runs from the first call to the last show.',
    barsLabel: 'Services across the season',
  },

  inbox: {
    heading: 'Scores, parts and drill',
    intro: 'Included when we write both the music and drill for a full show.',
    items: [
      { label: 'Scores', detail: 'Full wind and percussion scores.' },
      { label: 'Individual parts', detail: 'Parts for each instrument in the book.' },
      { label: 'Audio recordings', detail: 'Recordings your students can rehearse with.' },
      { label: 'Drill files', detail: 'The full drill, set by set.' },
    ],
    packet: {
      drill: 'Drill files',
      audio: 'Audio recordings',
      parts: { title: 'Mellophone 1', subtitle: 'Individual part', tag: 'Individual parts' },
      score: { title: 'Movement I', subtitle: 'Full score', kicker: 'Wind book', tag: 'Scores' },
    },
  },

  support: {
    heading: 'Clinics and show support',
    intro:
      'We can watch a rehearsal and help work out why a set takes too long to teach or a hit gets lost from the box. This is available to bands marching any show.',
    tileCaption: 'View from the judges’ box',
    items: [
      { name: 'Clinics', detail: 'We work with your students on music or visual, at your school or over video.' },
      {
        name: 'Judging feedback',
        detail: 'We look at the show from a judge’s seat and tell you what we’d spend rehearsal time on before the next contest.',
      },
      {
        name: 'Consultation & teaching',
        detail: 'We can help teach drill for a rehearsal or work with the band through the season.',
      },
      {
        name: 'Licensing',
        detail: 'We can handle music licensing or walk you through it for BOA, WGI and state associations.',
      },
    ],
    cta: { label: 'Ask about a clinic', href: '/contact?type=support' },
  },

  testimonials: {
    label: 'Director testimonials',
    quotes: [
      { author: 'Dr. Chris Lee', sentences: 1, highlight: 'timeliness and the ability to listen' },
      { author: 'Tyler Vandermeer', sentences: 1, highlight: 'timely, professional and accomplished' },
      { author: 'Dillon Watkins', from: 1, sentences: 1, highlight: 'professional and timely' },
      { author: 'Kolman McMurphy', sentences: 1, highlight: 'achievable and engaging' },
    ],
  },

  posterWall: {
    heading: 'Show examples',
    cta: { label: 'Browse the catalog', href: '/shows' },
    shows: [
      'fast-lane',
      'concrete-canvas',
      'the-night-circus',
      'gargoyle',
      'mechanica',
      'worlds-apart',
      'hive-mind',
      'snow-angels',
      'second-nature',
      'ignite',
      'bewitched',
      'art-shaped-box',
    ],
  },

  contact: {
    heading: 'Contact',
    body: 'If you have a tune in mind or a show from the catalog you keep coming back to, we can talk through what it would take to put it on the field.',
    cta: { label: 'Request a quote', href: '/contact' },
  },

  showAlt: '{title} show art',

  shows: {
    'art-shaped-box': { title: 'Art Shaped Box', image: `${ART}/79/image/e19f56a9-4829-4416-b729-f8af3aa2fa92.jpg` },
    bewitched: { title: 'Bewitched', image: `${ART}/77/image/326ad8fd-11ac-4477-a0ba-2317c1b7c1cb.jpg` },
    'concrete-canvas': { title: 'Concrete Canvas', image: `${ART}/76/image/336b281a-dff8-4f7c-9bb2-0168db85767a.jpg` },
    'fast-lane': { title: 'Fast Lane', image: `${ART}/81/image/68d9ceaf-9fe9-4969-9a7c-0a5fe09307bc.jpg` },
    gargoyle: { title: 'Gargoyle', image: `${ART}/29/image/1766462530938_d36gjgnpnfo.webp` },
    'hive-mind': { title: 'Hive Mind', image: `${ART}/67/image/fcab7a5e-56ef-4c2c-8f0a-cc94671cc63f.jpg` },
    ignite: { title: 'Ignite', image: `${ART}/66/image/0bedb39e-9d6a-4e36-bb0c-f7d1fee79715.jpg` },
    mechanica: { title: 'Mechanica', image: `${ART}/70/image/69226c27-44e0-440b-a345-6f26393aa017.jpg` },
    'second-nature': { title: 'Second Nature', image: `${ART}/78/image/ea305021-b470-4001-a0a4-19f44b80a40b.jpg` },
    'snow-angels': { title: 'Snow Angels', image: `${ART}/74/image/7c05c1a4-0339-42ac-a17a-a3c61acd6cbd.jpg` },
    'the-night-circus': { title: 'The Night Circus', image: `${ART}/73/image/9df5a7b3-1f37-4dc9-a083-048260e9946b.jpg` },
    'worlds-apart': { title: 'Worlds Apart', image: `${ART}/34/image/1766420813161_fcp5ejr0mca.webp` },
  },
};
