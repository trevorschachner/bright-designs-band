/**
 * Services page copy (/services). This is the single place to edit Services
 * copy. Sections appear below in the order they appear on the page:
 *
 *   hero → ways → season → services → inbox → process → support →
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
  /** Small line above a milestone, e.g. "Music by". */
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
  /** How many sentences of the testimonial to quote, from the start. */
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
  ways: {
    heading: string;
    intro: string;
    legend: { newMusic: string; existing: string };
    paths: Way[];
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
  services: {
    heading: string;
    intro: string;
    columns: { service: string; writes: string; how: string };
    rows: ServiceRow[];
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
  process: {
    heading: string;
    intro: string;
    columns: { step: string; what: string; get: string };
    /** Prefix before "You get" text on phones, where the table stacks. */
    getPrefix: string;
    /** `get` is rich (it may link to #inbox). */
    steps: ProcessStep[];
    footer: { question: string; links: Cta[] };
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
    headline: 'Your music lands by **May 1** and your drill by **Labor Day**.',
    body: 'We write competitive marching band shows: fully custom, partly custom, or straight from our catalog. Then we stay on with your band through the season.',
    primary: { label: 'Start a custom show', href: '/contact' },
    secondary: { label: 'Browse the catalog', href: '/shows' },
  },

  ways: {
    heading: 'Three ways to get a show',
    intro: 'The difference is how much of the music is new for your band.',
    legend: { newMusic: 'New music for your band', existing: 'Existing arrangement' },
    paths: [
      {
        id: 'custom',
        name: 'Fully custom',
        newMusicDots: 6,
        dotsLabel: 'All new music',
        summary: "A new show built from the ground up around your students' strengths and your competitive goals.",
        facts: [
          {
            label: 'You receive',
            value: [
              'Concept development and storyboard',
              'Custom wind and percussion arrangements',
              'Sound design and electronics',
              'Drill design and visual coordination',
              'Consultation through the season',
            ],
          },
          { label: 'Timing', value: 'Typically 6–12 weeks, depending on scope.' },
          { label: 'Revisions', value: 'Not capped at a set number of rounds.' },
          { label: 'Exclusivity', value: 'Yours alone.' },
        ],
        cta: { label: 'Start a custom show', href: '/contact?type=custom' },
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
        name: 'Partial custom',
        newMusicDots: 2,
        dotsLabel: 'Some new music, the rest existing',
        summary: "We write a few new pieces for your band and pair them with arrangements we've already written.",
        facts: [
          {
            label: 'You receive',
            value: [
              'New pieces written to your instrumentation and ability',
              'Existing arrangements to complete the show',
              "Drill and visual coordination [placeholder: confirm what's included]",
            ],
          },
          { label: 'Timing', value: 'Depends on how many new pieces we write. [placeholder: typical timeline]' },
          { label: 'Revisions', value: '[placeholder: confirm same as custom]' },
          {
            label: 'Exclusivity',
            value: 'New pieces are yours; existing arrangements carry regional exclusivity. [placeholder: confirm]',
          },
        ],
        cta: { label: 'Plan a partial custom show', href: '/contact?type=partial' },
        ctaStyle: 'outline',
        art: {
          main: {
            show: 'hive-mind',
            caption: 'Start from a show like [Hive Mind](/shows/hive-mind) and we write new pieces around it.',
          },
          row: [
            { show: 'mechanica', caption: '[Mechanica](/shows/mechanica)' },
            { show: 'second-nature', caption: '[Second Nature](/shows/second-nature)' },
          ],
        },
      },
      {
        id: 'catalog',
        name: 'From the catalog',
        newMusicDots: 0,
        dotsLabel: 'All existing music',
        summary: 'Every show on our site is for sale, as it is or rebuilt from movements across shows.',
        facts: [
          {
            label: 'Two options',
            value: [
              '**As-is:** a full show exactly as it appears on the site',
              '**Build your own:** arrangements mixed from different shows',
            ],
          },
          {
            label: 'You receive',
            value: '[placeholder: what ships with a catalog show, e.g. scores, parts, audio, drill]',
          },
          { label: 'Timing', value: '[placeholder: catalog turnaround]' },
          { label: 'Revisions', value: '[placeholder: changes to catalog music?]' },
          {
            label: 'Exclusivity',
            value: "Regional. You won't compete against another band doing the same show in your circuit.",
          },
        ],
        cta: { label: 'Browse the catalog', href: '/shows' },
        ctaStyle: 'outline',
        art: {
          main: { show: 'fast-lane', caption: 'As-is: [Fast Lane](/shows/fast-lane)' },
          mix: {
            label: 'Build your own show example',
            items: [
              { show: 'concrete-canvas', caption: 'A movement from [Concrete Canvas](/shows/concrete-canvas)' },
              { show: 'snow-angels', caption: 'A movement from [Snow Angels](/shows/snow-angels)' },
              { show: 'ignite', caption: 'A movement from [Ignite](/shows/ignite)' },
            ],
            note: 'Build your own: pick movements from any shows in the catalog and we put them together into one program.',
          },
        },
      },
    ],
  },

  season: {
    heading: 'Where each service sits in your season',
    intro:
      "The line is a custom show from first call to championships. Each bar is a service, placed where it's working on your show. The steps themselves are spelled out in the [process sheet](#process) below.",
    stops: [
      { id: 'first-call', label: 'First call', kind: 'stop' },
      { id: 'contracts', label: 'Contracts', kind: 'stop' },
      { id: 'concepts', label: 'Concepts', kind: 'stop' },
      { id: 'drafts', label: 'Drafts', kind: 'stop' },
      { id: 'music', label: 'May 1', kicker: 'Music by', kind: 'milestone' },
      { id: 'drill', label: 'Labor Day', kicker: 'Drill by', kind: 'milestone' },
      { id: 'season', label: 'Season support', kind: 'stop' },
      { id: 'championships', label: 'Championships', kind: 'end' },
    ],
    bars: [
      { service: 'coordination', label: 'Program coordination', note: 'first call to last show', from: 'first-call', to: 'championships', tone: 'outline' },
      { service: 'design', label: 'Custom show design', from: 'concepts', to: 'drafts', tone: 'lampshade' },
      { service: 'music', label: 'Music design', note: 'by May 1', from: 'drafts', to: 'music', tone: 'sky' },
      { service: 'visual', label: 'Visual design', note: 'by Labor Day', from: 'music', to: 'drill', tone: 'white' },
      { service: 'choreo', label: 'Choreography', from: 'drill', to: 'season', tone: 'deep' },
      { service: 'support', label: 'In-season support', from: 'season', to: 'championships', tone: 'deep' },
    ],
    wholeLineNote: 'runs the whole length of this line.',
    barsLabel: 'Services across the season',
  },

  services: {
    heading: 'Each service, on its own or as part of a show',
    intro:
      'A fully custom show includes all of these. Just need one piece? Music, visual design, choreography and coordination are each available on their own.',
    columns: { service: 'Service', writes: 'What we write', how: 'How we write it' },
    rows: [
      {
        id: 'design',
        name: 'Custom show design',
        when: 'Concepts onward',
        writes: ['Concept', 'Storyboard', 'Every service below'],
        how: 'We pitch several concepts for your band, storyboard the one you pick, then plan music and drill together from the first draft. Sold as a [fully custom show](#custom).',
        tile: { kind: 'show', show: 'art-shaped-box' },
      },
      {
        id: 'music',
        name: 'Music design',
        when: 'Drafts through May 1',
        writes: ['Winds', 'Percussion', 'Sound design & electronics'],
        how: "To your instrumentation and your students' ability, for ensembles at every skill level. From a blank page or from movements we've already arranged.",
        tile: { kind: 'drill', diagram: 'arc', caption: 'Hornline arc, front and center' },
      },
      {
        id: 'visual',
        name: 'Visual design',
        when: 'May 1 through Labor Day',
        writes: ['Drill', 'Coordinated staging'],
        how: "Staging that puts the big musical moments where the audience sees them, charted so it's clear to teach.",
        tile: { kind: 'drill', diagram: 'diagonal', caption: 'Diagonal into a company front' },
      },
      {
        id: 'choreo',
        name: 'Choreography',
        when: 'Alongside the drill',
        writes: ['Wind choreography', 'Guard choreography'],
        how: 'Packages of movement that fit the music and that your students can perform.',
        tile: { kind: 'drill', diagram: 'choreo', caption: 'Guard (yellow) staged around the winds' },
      },
      {
        id: 'coordination',
        name: 'Program coordination',
        when: 'First call to last show',
        writes: ['One point of contact', 'Your timeline'],
        how: 'One person from day one to the end of the season, keeping music, visual and theme on the same show and every deadline on the calendar.',
        tile: { kind: 'drill', diagram: 'leader', caption: 'One person out front, the team behind' },
      },
    ],
  },

  inbox: {
    heading: 'What lands in your inbox',
    intro:
      'A full custom show typically arrives as four sets of files. We work with bands nationwide, mostly over video calls, shared documents and these deliveries.',
    items: [
      { label: 'Scores', detail: 'Full wind and percussion scores.' },
      { label: 'Individual parts', detail: 'A part for every player, written to your instrumentation.' },
      { label: 'Audio recordings', detail: 'Recordings of the show for rehearsal.' },
      { label: 'Drill files', detail: 'The full drill, set by set.' },
    ],
    packet: {
      drill: 'Drill files',
      audio: 'Audio recordings',
      parts: { title: 'Mellophone 1', subtitle: 'Individual part', tag: 'Individual parts' },
      score: { title: 'Movement I', subtitle: 'Full score', kicker: 'Your show', tag: 'Scores' },
    },
  },

  process: {
    heading: 'How a custom show comes together',
    intro: 'Six steps. You talk to the people writing your show the whole way through.',
    columns: { step: 'Step', what: 'What happens', get: 'You get' },
    getPrefix: 'You get: ',
    steps: [
      {
        name: 'Consultation',
        what: "We talk through your goals, your ensemble's strengths and where the program is headed.",
        get: 'A first call with the people who will write the show',
      },
      { name: 'Contracts', what: 'Scope, agreement and timeline in writing.', get: 'A clear agreement and schedule' },
      { name: 'Design concepts', what: 'Several show concepts written around your band.', get: 'More than one concept to choose from' },
      {
        name: 'Drafts',
        what: 'Drafts on a regular schedule, with your feedback each round.',
        get: 'Drafts you can react to as the show takes shape',
      },
      { name: 'Completion', what: 'Final materials and rehearsal resources.', get: 'The files listed [above](#inbox)' },
      { name: 'Support', what: 'Adjustments, pacing and staging fixes through the season.', get: 'Help until the last performance' },
    ],
    footer: {
      question: 'Questions about any step?',
      links: [
        { label: 'Read the full process', href: '/process' },
        { label: 'Read the FAQ', href: '/faqs' },
      ],
    },
  },

  support: {
    heading: 'In-season support',
    intro: 'Once the show is on the field we keep working on it with you. Each of these can also be booked on its own.',
    tileCaption: 'Feedback from up in the box',
    items: [
      { name: 'Clinics', detail: 'Visual and music clinics with your band, on-site or virtual.' },
      { name: 'Judging feedback', detail: "Feedback from a judge's point of view, so you know what to clean before competition." },
      { name: 'Consultation & teaching', detail: 'One session or ongoing: pacing, staging fixes and adjustments as the show grows.' },
      { name: 'Licensing', detail: 'We handle music licensing or walk you through it for BOA, WGI and state associations.' },
    ],
    cta: { label: 'Book a clinic', href: '/contact?type=support' },
  },

  testimonials: {
    label: 'What directors say',
    quotes: [
      { author: 'Dr. Chris Lee', sentences: 1, highlight: 'a major part of our success' },
      { author: 'Jared Kaufman', sentences: 1, highlight: 'came together so quickly' },
      { author: 'Dillon Watkins', sentences: 2, highlight: 'timely in all they do' },
      { author: 'Kolman McMurphy', sentences: 1, highlight: 'achievable and engaging' },
    ],
  },

  posterWall: {
    heading: "Shows we've written",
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
    heading: "Tell us when your season starts and we'll **work backward** from there.",
    body: "Every show is quoted for your program; we don't list prices. Send your instrumentation and your circuit (BOA, WGI, state or regional) and we'll tell you which of the three ways fits.",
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
