/**
 * Homepage copy (/). This is the single place to edit homepage copy. Sections
 * appear below in the order they appear on the page:
 *
 *   hero → stats → (testimonials) → featured shows → services
 *
 * The page ends with the site-wide call to action (components/layout/cta-section.tsx).
 *
 * Not here: testimonial text (lib/data/testimonials.ts), the featured shows
 * (marked in the admin), the four service groups and their one-line
 * descriptions (lib/content/brand.ts, which reads lib/content/services.ts),
 * and the SEO title and description (lib/seo/metadata.ts).
 *
 * Markup: in `hero.headline`, wrap words in **double asterisks** to color
 * them sky blue. Nothing else is parsed.
 */

export type Cta = { label: string; href: string };

export const homeContent = {
  hero: {
    /** The brand line. Keep it word for word. */
    headline: 'Student centered **marching band design.**',
    body: 'We write custom music, drill and choreography for competitive high school marching bands. You can also buy a complete show from our catalog.',
    /** The outline button, then the filled one. */
    secondary: { label: 'Contact us', href: '/contact' } as Cta,
    primary: { label: 'View our shows', href: '/shows' } as Cta,
  },

  stats: {
    /** Screen-reader label for the row (it has no visible heading). */
    label: 'Bright Designs in numbers',
    items: [
      { value: '10+', label: 'Years Experience' },
      { value: '50+', label: 'Ensembles Served' },
      { value: '75+', label: 'Custom Shows' },
      { value: '250+', label: 'Arrangements' },
    ],
    cta: { label: 'See our design process', href: '/services#process' } as Cta,
  },

  featured: {
    heading: 'Featured shows',
    intro:
      'Recent shows from our catalog. Press play to hear a preview. Every show is for sale with its wind book, percussion book and sound design.',
    cta: { label: 'View all shows', href: '/shows' } as Cta,
    /** Shown when no show is marked as featured. */
    empty: { text: 'No featured shows right now.', cta: { label: 'Browse all shows', href: '/shows' } as Cta },
  },

  services: {
    heading: 'Design services',
    intro: 'Hire us for a full show or for one part of it.',
    cta: { label: 'See our services', href: '/services' } as Cta,
  },
} as const;
