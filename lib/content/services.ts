/** Service names, descriptions and page anchors also feed the catalog in structured data. */
export type Cta = { label: string; href: string }
export type ServicesContent = typeof servicesContent

const ART = "https://yibokqolsyxosftcupgz.supabase.co/storage/v1/object/public/Bright%20Designs/files/shows"

export const servicesContent = {
  hero: {
    headline: "Design services",
    body: "Some directors want the whole show from us. Some already have a drill writer or a percussion writer and need the rest. Either works. You get music before summer and drill before Labor Day, and if there’s a piece we can’t do ourselves, we’ll find somebody who can.",
    primary: { label: "Request a call", href: "/contact" },
  },
  menuLabel: "Services on this page",
  music: {
    heading: "Music",
    /** The sentence shown as the section heading; `heading` is the small label above it and the menu name. */
    statement: "Two sets of eyes before it ever gets to your desk.",
    intro: "Every great author has a great editor. Sometimes Trevor writes the first draft and sometimes Brighton does. Then the other one tears it apart, sometimes for a week, and sends it back.",
    paths: [
      {
        id: "custom-music",
        name: "Custom music",
        short: "A new book for your band.",
        summary:
          "A new book for the students you have this year: winds, percussion and sound design, or just the winds if your staff writes percussion. Fall may be a long way off, but we’re ready to write today.",
        detail:
          "We’ll have opinions about what works, and we’re open to healthy debate. If a part is too much for your students, we’ll get on a call and go through the score with you. The music is exclusive to your program.",
        show: "the-night-circus",
        cta: { label: "Ask about custom music", href: "/contact?interest=Custom%20music" },
      },
      {
        id: "build-your-own",
        name: "Build your own show",
        short: "Movements from different shows.",
        summary:
          "Pick the movements you like from our library and we’ll make them one show for your band. We don’t call it a box show, because we still rework it for your students.",
        detail: "It’s a good fit for a rebuilding year, or when you’re saving up for a full custom book. We can write a new movement too if you’re still looking for a closer.",
        show: "concrete-canvas",
        cta: { label: "Browse arrangements", href: "/arrangements" },
      },
      {
        id: "resale",
        name: "Full show resale",
        short: "The music from a catalog show.",
        summary:
          "A finished show from our catalog, so you can hear all of it before you decide. You get the wind book, percussion book and sound design as scores, parts, MP3s and XML files. Drill is separate and always written new for your band.",
        detail: "Tell us your circuit so we can check whether the show is available for your season.",
        show: "fast-lane",
        cta: { label: "View the show catalog", href: "/shows" },
      },
    ],
  },
  visual: {
    heading: "Visual design",
    statement: "We write music and we teach visual.",
    intro: "Teaching it is how we know what a 14-year-old can do compared with a 17-year-old senior. One warning: nobody ever likes the color guard staging. It’s a running joke with every drill writer we know. We’ll get it as close as we can.",
    rows: [
      {
        id: "drill",
        name: "Custom drill",
        short: "We write drill for your instrumentation and guard numbers.",
        how: "We try never to write a step bigger than a 6 to 5. If the winds have a hard passage, we keep them in one spot and let the guard carry the visual. Text us the morning of band camp with how many students showed up and we’ll work them in.",
      },
      {
        id: "choreography",
        name: "Choreography",
        short: "We write for winds, color guard or both.",
        how: "For a big produced moment we’ll often point you to your own guard staff, because they’re the ones who’ll be there to teach it. We write the moments for the band.",
      },
      {
        id: "aesthetic",
        name: "Aesthetic design",
        short: "We design uniforms, flags, props and floors.",
        how: "We like to settle the look while we’re still writing the music, so the props and uniforms have time to matter in the show. That’s why we’ll ask you about props in February.",
      },
    ],
  },
  coordination: {
    id: "coordination",
    heading: "Program coordination",
    short: "We schedule the work and lead calls with your designers.",
    intro:
      "We’re your one point of contact for the whole show: the concept, the music, the props and the uniforms. Some directors bring us an idea, some want a few options to choose from, and some want us to just tell them the show. Any of those works.",
    cta: { label: "Ask about coordination", href: "/contact?interest=Program%20coordination" },
  },
  judging: {
    id: "judging",
    heading: "Judging",
    short: "We judge marching band competitions.",
    intro:
      "If you’re putting together a panel for a marching band competition, send us the event date, location and caption you need covered.",
    cta: { label: "Ask about judging", href: "/contact?interest=Judging" },
  },
  /** What we turn down, so a director can tell early whether we fit. */
  limits: {
    id: "limits",
    heading: "Limits",
    statement: "What we don’t do",
    items: [
      {
        name: "We don’t try to do a million schools.",
        why: "We keep a pretty compact list and work with directors who want the same things we want. All of us have day jobs. A short list is how nothing has ever gone out late.",
      },
      {
        name: "We don’t use ghostwriters.",
        why: "Brighton and Trevor write your wind book, and they’re the ones on the call when you want to go through the score. When somebody else writes your percussion, sound design or choreography, you’ll know their name. They’re on our About page.",
      },
      {
        name: "We’re not the right fit for every band.",
        why: "Our sweet spot is a band that’s regionally competitive and looking at its state championship or a first Bands of America regional. Our drill works best for bands of 50 to 125. If we’re not the right fit for yours, we have a list of people we’d trust fully and we’ll bring one in. If it doesn’t work out with them, that’s on us.",
      },
    ],
  },
  /** The story behind the timeliness line in lib/content/brand.ts. */
  onTime: {
    id: "on-time",
    heading: "Timeliness",
    statement: "We’ve never delivered anything late.",
    paragraphs: [
      "Ever. It’s the thing we stand on.",
      "Picture spring camp. The whole wind book is on the stands and your students read the show down for the first time. You hear right away which part is too hard and which section goes on too long. Tell us that week. Nobody has it memorized yet, so we can still water it down or rewrite it.",
      "That only works if the music shows up early, which is why we don’t try to do a million schools. And when we bring in a percussion writer and they run late, that’s on us. We’ll take the blame.",
    ],
  },
  process: {
    heading: "Design schedule",
    statement: "We start with two questions.",
    intro: "When will your students read the music? When will they learn the first set?",
    columns: { step: "Step", what: "What happens", get: "You get" },
    getPrefix: "You get",
    steps: [
      {
        name: "First call",
        what: "We talk about last season, who’s coming back and what you’d like to try this year.",
        get: "A plan for instrumentation, difficulty and soloists.",
      },
      {
        name: "Agreement",
        what: "We decide who’s writing each part of the show and when you need it.",
        get: "A written agreement and delivery schedule.",
      },
      {
        name: "Concept and cut track",
        what: "We splice recordings together so you can hear the order and pacing of the show before we arrange it.",
        get: "A cut track to share with your staff.",
      },
      {
        name: "Drafts",
        what: "We send the music as we write it. You tell us which parts need another pass.",
        get: "Draft scores and audio.",
      },
      {
        name: "Delivery",
        what: "We send the whole wind book together so the band can read it in one rehearsal.",
        get: "[Scores, parts and audio](#inbox-h) before summer. If we’re writing drill, you get it before Labor Day.",
      },
      {
        name: "Rehearsal adjustments",
        what: "We can watch a run and talk through what you’re hearing and seeing on the field.",
        get: "Changes to parts, pacing or staging as needed.",
      },
    ],
    footer: {
      label: "Working with us",
      links: [
        { label: "Design process", href: "/process" },
        { label: "FAQs", href: "/faqs" },
      ],
    },
  },
  /** What the first call is, so a director knows what they are signing up for. */
  firstCall: {
    id: "first-call",
    heading: "First call",
    statement: "We show up to the first call with a ton of questions.",
    paragraphs: [
      "You’re in the room with your students every day and we’re not, so the first call is us trying to catch up. Who’s coming back? Who can you hand a solo to and know they’ll get it right? Where do you want the band to be in three to five years? We work backwards from your answers.",
      "We won’t shovel all the logistics at you at once. After the call you’ll get a strengths and weaknesses chart for your band, and a draft agreement with the price on it so you have something to show your boosters.",
    ],
    cta: { label: "Request a call", href: "/contact" },
  },
  inbox: {
    heading: "Rehearsal materials",
    intro:
      "For music, we send the full score, individual parts and recordings your students can practice with. If we’re also writing drill, we include drill files for every set.",
  },
  testimonials: {
    label: "Director testimonials",
    quotes: [
      { author: "Dr. Chris Lee", from: 0, sentences: 1, highlight: "timeliness and the ability to listen" },
      { author: "Tyler Vandermeer", from: 0, sentences: 1, highlight: "timely, professional and accomplished" },
      { author: "Dillon Watkins", from: 1, sentences: 1, highlight: "professional and timely" },
      { author: "Kolman McMurphy", from: 0, sentences: 1, highlight: "achievable and engaging" },
    ],
  },

  showAlt: "{title} show art",
  shows: {
    "concrete-canvas": { title: "Concrete Canvas", image: `${ART}/76/image/336b281a-dff8-4f7c-9bb2-0168db85767a.jpg` },
    "fast-lane": { title: "Fast Lane", image: `${ART}/81/image/68d9ceaf-9fe9-4969-9a7c-0a5fe09307bc.jpg` },
    "the-night-circus": {
      title: "The Night Circus",
      image: `${ART}/73/image/9df5a7b3-1f37-4dc9-a083-048260e9946b.jpg`,
    },
  },
} as const
