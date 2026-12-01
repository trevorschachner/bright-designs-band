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

/*
 * Open questions before launch
 * ----------------------------
 * Numbers match OPEN-QUESTIONS.md from the copy deck. Items 1–7 are shown on
 * the page as the bracketed [ASK TREVOR: …] text so they can't ship by
 * accident; replace each with Trevor's answer.
 *
 *  1. Partial custom scope       ways.paths[partial] "You receive", 3rd item
 *  2. Partial custom timing      ways.paths[partial] "Timing"
 *  3. Partial custom revisions   ways.paths[partial] "Revisions"
 *  4. Partial custom exclusivity ways.paths[partial] "Exclusivity"
 *  5. Catalog files              ways.paths[catalog] "You receive"
 *  6. Catalog timing             ways.paths[catalog] "Timing"
 *  7. Catalog edits              ways.paths[catalog] "Revisions" (the sentence
 *                                before the bracket also needs approval)
 *
 * Items 8–15 ask Trevor to approve copy that is already in place:
 *  8. Custom music dates         hero.headline, season stops/bars, process step 5
 *  9. Consultation chart         process step 1 "You get"
 * 10. Design calls and playlists services.rows[design|coordination].how, process step 3
 * 11. Cut track                  process step 3
 * 12. Two arrangers              services.rows[music].how
 * 13. Custom revisions           ways.paths[custom] "Revisions"
 * 14. Staging                    services.rows[visual].how
 * 15. About                      not on this page (About copy)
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
    /** Label above the "You get" text on phones, where the table stacks. */
    getPrefix: string;
    /** `get` is rich (it may link to #inbox). */
    steps: ProcessStep[];
    /** `label` sits before the links. */
    footer: { label: string; links: Cta[] };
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
    headline: 'We get you **winds by May 1** and **drill by Labor Day**.',
    body: 'We write competitive marching band shows for high school bands. Bring us a concept, a favorite tune or the box show you keep coming back to. We’ll tell you what we’d do with it.',
    primary: { label: 'Start a custom show', href: '/contact' },
    secondary: { label: 'Browse the catalog', href: '/shows' },
  },

  ways: {
    heading: 'Three ways to get a show',
    intro: 'Pick how much of the book you want us to write from scratch.',
    legend: { newMusic: 'Written for your band', existing: 'From the catalog' },
    paths: [
      {
        id: 'custom',
        name: 'Fully custom',
        newMusicDots: 6,
        dotsLabel: 'All the music is written for your band',
        summary:
          'We start with who you have in each section, who can carry a solo and where you want to take the band over the next few years.',
        facts: [
          {
            label: 'You receive',
            value: [
              'Show concept and storyboard',
              'Wind and percussion books written for your band',
              'Sound design and electronics',
              'Drill and visual coordination',
              'Consultation through the season',
            ],
          },
          { label: 'Timing', value: 'Usually 6–12 weeks, depending on what we’re writing.' },
          { label: 'Revisions', value: 'We keep editing the music and drill until they work for your band.' },
          { label: 'Exclusivity', value: 'Only your program gets this show.' },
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
        dotsLabel: 'New music mixed with catalog arrangements',
        summary:
          'We can write a tune or two for your band and build the rest of the book from arrangements we already have.',
        facts: [
          {
            label: 'You receive',
            value: [
              'New pieces for your instrumentation and ability',
              'Catalog arrangements to finish the book',
              // Open question 1.
              '[ASK TREVOR: Are drill and visual coordination included with partial custom or booked separately?]',
            ],
          },
          // Open question 2.
          { label: 'Timing', value: '[ASK TREVOR: What turnaround should we publish for partial custom?]' },
          // Open question 3.
          {
            label: 'Revisions',
            value: '[ASK TREVOR: Does the custom revision policy also cover partial custom, including reused charts?]',
          },
          // Open question 4.
          {
            label: 'Exclusivity',
            value: '[ASK TREVOR: Are new charts exclusive to the program and reused charts exclusive within its circuit?]',
          },
        ],
        cta: { label: 'Plan a partial custom show', href: '/contact?type=partial' },
        ctaStyle: 'outline',
        art: {
          main: {
            show: 'hive-mind',
            caption: 'Start with a show like [Hive Mind](/shows/hive-mind) and we can write new pieces around it.',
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
        dotsLabel: 'Music from the catalog',
        summary:
          'If you can already hear your band in a box show, you don’t need to hire us for custom. Pick the book you want and we can take it from there.',
        facts: [
          {
            label: 'Two options',
            value: ['Take a complete show as written.', 'Build your own show from movements in the catalog.'],
          },
          // Open question 5.
          {
            label: 'You receive',
            value:
              '[ASK TREVOR: What files come with a full catalog show and with a build-your-own show? Is drill separate for both?]',
          },
          // Open question 6.
          {
            label: 'Timing',
            value: '[ASK TREVOR: What turnaround should we publish for a show as written and for a build-your-own show?]',
          },
          // Open question 7.
          {
            label: 'Revisions',
            value:
              'We can re-score a book for your instrumentation or swap in a different tune. [ASK TREVOR: Which catalog changes are included, and when does a swap count as partial custom?]',
          },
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
            note: 'Pick the movements you want and we’ll put them together into one show.',
          },
        },
      },
    ],
  },

  season: {
    heading: 'From first call to championships',
    intro:
      'We work backward from when you need to teach the show. This is how we schedule a custom season. For what we send you along the way, [read the design steps](#process).',
    stops: [
      { id: 'first-call', label: 'First call', kind: 'stop' },
      { id: 'contracts', label: 'Contracts', kind: 'stop' },
      { id: 'concepts', label: 'Concepts', kind: 'stop' },
      { id: 'drafts', label: 'Drafts', kind: 'stop' },
      { id: 'music', label: 'May 1', kicker: 'Wind book by', kind: 'milestone' },
      { id: 'drill', label: 'Labor Day', kicker: 'Drill by', kind: 'milestone' },
      { id: 'season', label: 'Season support', kind: 'stop' },
      { id: 'championships', label: 'Championships', kind: 'end' },
    ],
    bars: [
      { service: 'coordination', label: 'Program coordination', note: 'First call to last show', from: 'first-call', to: 'championships', tone: 'outline' },
      { service: 'design', label: 'Custom show design', from: 'concepts', to: 'drafts', tone: 'lampshade' },
      { service: 'music', label: 'Music design', note: 'Winds by May 1', from: 'drafts', to: 'music', tone: 'sky' },
      { service: 'visual', label: 'Visual design', note: 'Drill by Labor Day', from: 'music', to: 'drill', tone: 'white' },
      { service: 'choreo', label: 'Choreography', from: 'drill', to: 'season', tone: 'deep' },
      { service: 'support', label: 'In-season support', from: 'season', to: 'championships', tone: 'deep' },
    ],
    wholeLineNote: 'runs from the first call to the last show.',
    barsLabel: 'Services across the season',
  },

  services: {
    heading: 'What we do for your band',
    intro:
      'We can take on the whole show. If your staff already has part of it covered, you can hire us for music, visual design, choreography or coordination on its own.',
    columns: { service: 'Service', writes: 'What you get', how: 'How we work' },
    rows: [
      {
        id: 'design',
        name: 'Custom show design',
        when: 'From concept onward',
        writes: ['Show concept', 'Storyboard', 'Music, visual design, choreography and coordination'],
        how: 'We bring you a few ideas and storyboard the one you pick. We get the visual designer on the calls so we can plan the big hits together before anyone starts writing. Included in a [fully custom show](#custom).',
        tile: { kind: 'show', show: 'art-shaped-box' },
      },
      {
        id: 'music',
        name: 'Music design',
        when: 'Winds by May 1',
        writes: ['Wind book', 'Percussion book', 'Sound design and electronics'],
        how: 'Trevor and Brighton both go through every piece in the wind book. One of us writes the draft and the other gets a turn with the red pen. We write for the players you have, down to who can carry a solo.',
        tile: { kind: 'drill', diagram: 'arc', caption: 'Hornline arc at the front of the field' },
      },
      {
        id: 'visual',
        name: 'Visual design',
        when: 'Drill by Labor Day',
        writes: ['Drill', 'Staging'],
        how: 'We go through the score letter by letter to decide what people should be looking at. If a player has a solo, we work out how to get them out of the form before they need to play.',
        tile: { kind: 'drill', diagram: 'diagonal', caption: 'Diagonal into a company front' },
      },
      {
        id: 'choreo',
        name: 'Choreography',
        when: 'Alongside drill',
        writes: ['Wind choreography', 'Guard choreography'],
        how: 'We write movement to the counts in the book and to what your students can do. The guard and winds need to know where they fit in the same picture.',
        tile: { kind: 'drill', diagram: 'choreo', caption: 'Guard in yellow around the winds' },
      },
      {
        id: 'coordination',
        name: 'Program coordination',
        when: 'First call to last show',
        writes: ['One point of contact', 'A schedule for the season'],
        how: 'You have one person to call while we keep the writers talking to each other. We like to get the team on a design call every week or two while we’re hashing out ideas.',
        tile: { kind: 'drill', diagram: 'leader', caption: 'One contact for the design team' },
      },
    ],
  },

  inbox: {
    heading: 'What lands in your inbox',
    intro:
      'Here’s what we usually send for a fully custom show. We work with bands across the country, mostly by video call and shared files.',
    items: [
      { label: 'Scores', detail: 'Full wind and percussion scores.' },
      { label: 'Individual parts', detail: 'Parts for the instrumentation you gave us.' },
      { label: 'Audio recordings', detail: 'Recordings your students can rehearse with.' },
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
    heading: 'How we write your show',
    intro:
      'Strong opinions, loosely held. We’ll tell you why we picked a tune, and we want you to tell us if you can’t hear your band playing it.',
    columns: { step: 'Step', what: 'What happens', get: 'You get' },
    getPrefix: 'You get',
    steps: [
      {
        name: 'Consultation',
        what: 'We talk about last season, your goals and who’s coming back. Tell us where the band is strong and where it needs room to grow.',
        get: 'A strengths and weaknesses chart for your instrumentation, difficulty and soloists.',
      },
      {
        name: 'Contracts',
        what: 'We agree on what we’re writing and when you need it.',
        get: 'A written agreement and delivery schedule.',
      },
      {
        name: 'Design concepts',
        what: 'We share playlists, settle on a concept and splice the music into a cut track. We listen for where the big moments land before we write the book.',
        get: 'Show ideas to choose from and a cut track to sign off on.',
      },
      {
        name: 'Drafts',
        what: 'We send drafts as we write them. Tell us if a part sits too high or a transition drags, and we’ll go back into the score.',
        get: 'Drafts you can hear and mark up as the book takes shape.',
      },
      {
        name: 'Completion',
        what: 'We aim to have the whole wind book in your hands by your first spring camp. Let the kids play it and tell us what needs another pass.',
        get: '[Scores, parts, audio and drill files](#inbox-h) on your delivery schedule.',
      },
      {
        name: 'Support',
        what: 'Once the band is on the field, we can adjust the music, pacing or staging based on what you’re seeing in rehearsal.',
        get: 'A design team you can still call before your last show.',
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

  support: {
    heading: 'In-season support',
    intro:
      'If something takes too long to move or the big hit gets lost from the box, call us. We can help even if we didn’t write your show.',
    tileCaption: 'View from the judges’ box',
    items: [
      { name: 'Clinics', detail: 'We work with your students on music or visual, at your school or over video.' },
      {
        name: 'Judging feedback',
        detail: 'We look at the show from a judge’s seat and tell you what we’d spend rehearsal time on before the next contest.',
      },
      {
        name: 'Consultation & teaching',
        detail:
          'Bring us in once or keep us on through the season. We can help with teaching, pacing and staging as the show goes on the field.',
      },
      {
        name: 'Licensing',
        detail: 'We can handle music licensing or walk you through it for BOA, WGI and state associations.',
      },
    ],
    cta: { label: 'Book a clinic', href: '/contact?type=support' },
  },

  testimonials: {
    label: 'What directors say',
    quotes: [
      { author: 'Dr. Chris Lee', sentences: 1, highlight: 'a major part of our success' },
      { author: 'Jared Kaufman', sentences: 1, highlight: 'came together so quickly' },
      { author: 'Dillon Watkins', from: 2, sentences: 1, highlight: 'we had just as much fun teaching it' },
      { author: 'Kolman McMurphy', sentences: 1, highlight: 'achievable and engaging' },
    ],
  },

  posterWall: {
    heading: 'Shows we’ve written',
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
    heading: 'Tell us when **you start teaching**',
    body: 'Send us your spring camp date, what you know about your numbers and where you compete. If you’ve got a tune you can’t get out of your head, send us that too.',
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
