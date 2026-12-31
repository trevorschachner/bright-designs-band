/**
 * How Bright Designs describes itself, in one place.
 *
 * The homepage, the default meta description, the Organization and service
 * structured data, /llms.txt and the footer all read from here, so search
 * engines, AI assistants and directory listings see the same company
 * described the same way. Copy the `short` or `long` text below when you fill
 * in a profile somewhere else (Google Business Profile, a vendor directory,
 * a marketplace listing).
 *
 * Rules for this file:
 * - `idea`, `tagline` and `timeliness` are the owners' wording. Keep them word
 *   for word.
 * - No prices, and no dates more exact than "before summer" and "before
 *   Labor Day".
 * - A catalog show is music only (winds, percussion, sound design). Drill is
 *   always written new for the band that buys it.
 */

import { servicesContent } from './services'

export const brand = {
  name: 'Bright Designs',
  legalName: 'Bright Designs LLC',
  /** The domain and social handles read "Bright Designs Band"; it is not the company name. */
  alternateName: 'Bright Designs Band',
  founded: '2017',
  email: 'hello@brightdesigns.band',
  location: 'South Carolina',

  /** The brand idea. */
  idea: 'Student centered marching band design',
  /** The brand tagline (the site-wide call to action). */
  tagline: 'Give your students a show they deserve to perform.',
  /** The reason directors give for hiring us again, in Trevor's words. */
  timeliness:
    'We pride ourselves on our timeliness and responsiveness. You don’t have to worry about another designer ghosting you.',

  /** What happens when a director contacts us, under the timeliness line at the foot of every page. */
  firstCall:
    'We show up to the first call with a ton of questions about your students. Afterwards you get a draft agreement to show your boosters.',

  /** The same spot on catalog pages (shows, arrangements, collections, the builder), where the reader is buying a show, not commissioning one. */
  catalogNext:
    'Tell us the show and your circuit, and we’ll check that it’s available for your season.',

  /** What we are, in a few words. */
  category: 'Marching band show design',

  oneLine:
    'We write music, drill and choreography for high school marching bands. Our catalog includes winds, percussion and sound design.',

  short:
    'Bright Designs is a marching band design company in South Carolina. We write music, drill and choreography for high school bands. Our catalog shows include winds, percussion and sound design. We write drill separately for each band. We deliver music before summer and drill before Labor Day.',

  long: [
    'Trevor Schachner, Brighton Barrineau and Ryan Wilhite started Bright Designs in South Carolina in 2017. We write for competitive high school marching bands across the country.',
    'You can bring us a show idea, a piece of music or just your instrumentation. We write custom music, arrange movements from our library into a new show and sell complete music books from our catalog. We also write drill and choreography, design uniforms, flags, props and floors, coordinate design teams and judge competitions.',
    'We put the schedule in writing before we start. Music is delivered before summer and drill before Labor Day.',
  ],
} as const

/**
 * The four groups of services, in the order /services presents them, each
 * with the services inside it. Names and one-line descriptions come from the
 * Services copy (lib/content/services.ts), so they cannot drift from the page.
 */
export const serviceGroups = [
  {
    id: 'music',
    name: servicesContent.music.heading,
    summary:
      'We can write your wind book, percussion book or sound design. You can also choose music from the catalog.',
    services: servicesContent.music.paths.map(({ id, name, short, summary }) => ({ id, name, short, description: summary })),
  },
  {
    id: 'visual',
    name: servicesContent.visual.heading,
    summary: 'We write drill and choreography and design uniforms, flags, props and floors.',
    services: servicesContent.visual.rows.map(({ id, name, short, how }) => ({ id, name, short, description: `${short} ${how}` })),
  },
  {
    id: servicesContent.coordination.id,
    name: servicesContent.coordination.heading,
    summary: servicesContent.coordination.short,
    services: [
      {
        id: servicesContent.coordination.id,
        name: servicesContent.coordination.heading,
        short: servicesContent.coordination.short,
        description: servicesContent.coordination.intro,
      },
    ],
  },
  {
    id: servicesContent.judging.id,
    name: servicesContent.judging.heading,
    summary: servicesContent.judging.short,
    services: [
      {
        id: servicesContent.judging.id,
        name: servicesContent.judging.heading,
        short: servicesContent.judging.short,
        description: servicesContent.judging.intro,
      },
    ],
  },
] as const

/** Every service, flat, in page order. */
export const services = serviceGroups.flatMap<(typeof serviceGroups)[number]["services"][number]>((group) => group.services)

/**
 * The collection pages worth linking from the homepage, the catalog and the
 * footer: the ways a director narrows the catalog first. Slugs are checked
 * against lib/collections.ts by lib/content/__tests__/brand.test.ts.
 */
export const browseBy = [
  { label: 'Small bands', slug: 'small-band-marching-band-shows' },
  { label: 'Grade 2', slug: 'easy-marching-band-shows' },
  { label: 'Grade 3', slug: 'grade-3-marching-band-shows' },
  { label: 'Grades 4–5', slug: 'competitive-marching-band-shows' },
  { label: 'New for 2027', slug: 'new-marching-band-shows-2027' },
  { label: 'Indoor winds', slug: 'indoor-winds-shows' },
] as const
