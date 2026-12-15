/** Service names, descriptions and page anchors also feed the catalog in structured data. */
export type Cta = { label: string; href: string }
export type ServicesContent = typeof servicesContent

const ART = "https://yibokqolsyxosftcupgz.supabase.co/storage/v1/object/public/Bright%20Designs/files/shows"

export const servicesContent = {
  hero: {
    headline: "Design services",
    body: "Tell us what your staff is writing and where you need a hand. We set the schedule around your rehearsals, with music before summer and drill before Labor Day.",
    primary: { label: "Request a call", href: "/contact" },
  },
  menuLabel: "Services on this page",
  music: {
    heading: "Music",
    intro: "You can start with a piece you want to play, a movement you heard in our catalog or a whole show you like.",
    paths: [
      {
        id: "custom-music",
        name: "Custom music",
        short: "A new book for your band.",
        summary:
          "We write the wind book, percussion book and sound design for your band. If your staff writes percussion, we can take just the winds and sound design.",
        detail:
          "We send drafts for you to read through and revise the parts with you. The music is exclusive to your program.",
        show: "the-night-circus",
        cta: { label: "Ask about custom music", href: "/contact?interest=Custom%20music" },
      },
      {
        id: "build-your-own",
        name: "Build your own show",
        short: "Movements from different shows.",
        summary:
          "Say you like the opener from one show and the ballad from another. Send us both titles. We’ll work out how to get from one to the other.",
        detail: "We can also write a new movement if you’re still looking for a closer.",
        show: "concrete-canvas",
        cta: { label: "Browse arrangements", href: "/arrangements" },
      },
      {
        id: "resale",
        name: "Full show resale",
        short: "The music from a catalog show.",
        summary:
          "A catalog show includes the wind book, percussion book and sound design. You get scores, parts, MP3s and XML files. Drill is separate and always written new for your band.",
        detail: "Tell us your circuit so we can check whether the show is available for your season.",
        show: "fast-lane",
        cta: { label: "View the show catalog", href: "/shows" },
      },
    ],
  },
  visual: {
    heading: "Visual design",
    intro: "If your guard staff writes the work, we can write the drill and plan the staging with them.",
    rows: [
      {
        id: "drill",
        name: "Custom drill",
        short: "We write drill for your instrumentation and guard numbers.",
        how: "We go through the score letter by letter. If a mellophone has a solo at letter C, we plan where that player needs to be at B and how many counts they have to get there.",
      },
      {
        id: "choreography",
        name: "Choreography",
        short: "We write for winds, color guard or both.",
        how: "We check the counts against the drill. Are the winds standing still for the whole phrase? How much room does the guard have between files?",
      },
      {
        id: "aesthetic",
        name: "Aesthetic design",
        short: "We design uniforms, flags, props and floors.",
        how: "If you’re keeping your uniforms, for instance, we can design a set of flags around the colors you already have.",
      },
    ],
  },
  coordination: {
    id: "coordination",
    heading: "Program coordination",
    short: "We schedule the work and lead calls with your designers.",
    intro:
      "We bring your staff and designers together to decide how the music, drill and guard work fit. We set the schedule and run the design calls, whether you work with our writers or your own.",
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
  process: {
    heading: "Design schedule",
    intro: "We start with two questions. When will your students read the music? When will they learn the first set?",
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
