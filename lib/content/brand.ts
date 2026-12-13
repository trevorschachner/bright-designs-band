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

  /** What we are, in a few words. */
  category: 'Marching band show design',

  /** One sentence. Meta descriptions and bios with a tight limit. */
  oneLine:
    'Custom marching band music, drill and choreography for competitive high school bands, and complete shows for sale from our catalog.',

  /** About 50 words. Directory listings and the Organization schema. */
  short:
    'Bright Designs is a marching band show design company based in South Carolina. We write custom music, drill and choreography for competitive high school marching bands, coordinate design teams, and sell complete shows from our catalog. We deliver music before summer and drill before Labor Day.',

  /** About 110 words. /llms.txt and longer profiles. */
  long: [
    'Bright Designs is a marching band show design company based in South Carolina. Trevor Schachner, Brighton Barrineau and Ryan Wilhite started it in 2017 as three friends writing for bands they knew. All three marched drum corps. Today we write for over 25 schools a year, most of them competitive high school marching bands.',
    'Our work is student centered: we write each show around the students who will perform it, what they play and march well now and what will stretch them. Directors hire us for a full show or for one part of it, and every show in our catalog is for sale.',
    'We pride ourselves on our timeliness and responsiveness. Music is delivered before summer and drill before Labor Day.',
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
      'New music written for your band, a show built from movements in our library, or a complete show from the catalog.',
    services: servicesContent.music.paths.map(({ id, name, short, summary }) => ({ id, name, short, description: summary })),
  },
  {
    id: 'visual',
    name: servicesContent.visual.heading,
    summary: 'Custom drill, choreography for winds or color guard, and the look of the show.',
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
export const services = serviceGroups.flatMap((group) => group.services)

/**
 * The collection pages worth linking from the homepage, the catalog and the
 * footer: the ways a director narrows the catalog first. Slugs are checked
 * against lib/collections.ts by lib/content/__tests__/brand.test.ts.
 */
export const browseBy = [
  { label: 'Small bands', slug: 'small-band-marching-band-shows' },
  { label: 'Easy (grade 2)', slug: 'easy-marching-band-shows' },
  { label: 'Grade 3', slug: 'grade-3-marching-band-shows' },
  { label: 'Competitive (grade 4–5)', slug: 'competitive-marching-band-shows' },
  { label: 'New for 2027', slug: 'new-marching-band-shows-2027' },
  { label: 'Indoor winds', slug: 'indoor-winds-shows' },
] as const
