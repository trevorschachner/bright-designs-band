/**
 * Homepage copy (/). This is the single place to edit homepage copy. Sections
 * appear below in the order they appear on the page:
 *
 *   hero → stats → featured shows → timing (with the testimonials) → services
 *
 * The page ends with the site-wide call to action (components/layout/cta-section.tsx).
 *
 * Not here: testimonial text (lib/data/testimonials.ts), the featured shows
 * (marked in the admin), the timeliness line and the service names
 * (lib/content/brand.ts), and the SEO title and description (lib/seo/metadata.ts).
 *
 * Markup: in `hero.headline`, wrap words in **double asterisks** to color
 * them sky blue. Nothing else is parsed.
 */

export type Cta = { label: string; href: string };

export const homeContent = {
  hero: {
    /** The brand line. Keep it word for word. */
    headline: 'Student centered **marching band design.**',
    body: 'We write music, drill and choreography for high school marching bands. You can also buy any show in our catalog.',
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
  },

  featured: {
    heading: 'Featured shows',
    intro: 'Press play to hear one. Each show comes with the wind book, percussion book and sound design.',
    cta: { label: 'View all shows', href: '/shows' } as Cta,
    /** Shown when no show is marked as featured. */
    empty: { text: 'No featured shows right now.', cta: { label: 'Browse all shows', href: '/shows' } as Cta },
  },

  timing: {
    dates: [
      { what: 'Music', when: 'before summer' },
      { what: 'Drill', when: 'before Labor Day' },
    ],
    quotesLabel: 'What directors say',
  },

  services: {
    heading: 'What we do',
    intro: 'Hire us for the whole show or for the one part your staff isn’t writing.',
    cta: { label: 'See our services', href: '/services' } as Cta,
  },
} as const;
