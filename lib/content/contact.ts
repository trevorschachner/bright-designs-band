/**
 * Contact page copy (/contact). This is the single place to edit the Contact
 * page's heading, lead and confirmation message, and the list of services the
 * inquiry form offers.
 *
 * /contact is the form itself, so it is the one page that does not end with
 * the site-wide call to action.
 *
 * Not here: the form's field labels and error messages
 * (components/forms/inquiry-form.tsx), the email address (lib/content/legal.ts)
 * and the SEO title and description (app/contact/layout.tsx).
 *
 * `{email}` is replaced with the contact address. No reply times: we say that
 * we reply, not how fast.
 */

export const contactContent = {
  hero: {
    headline: 'Contact us',
    body: 'Tell us about your band and what you need. We read every one of these and reply by email.',
  },
  /** A short list beside the form. */
  helps: {
    heading: 'Helpful to include',
    items: [
      'Your numbers by instrument, even rough ones',
      'What your staff is already writing',
      'The title and your circuit, if you have your eye on a catalog show',
    ],
  },
  /** The line and address under the lead. */
  direct: { label: 'Or email us at', after: '.' },
  /** Shown in place of the form once an inquiry is sent. */
  sent: {
    heading: 'Got it. Thanks for writing.',
    body: 'We’ll reply from {email}. If you don’t see it, check your spam folder, or write to us directly.',
    emailButton: 'Email {email}',
    browse: { label: 'Browse shows', href: '/shows' },
  },
  errors: {
    send: 'Your inquiry didn’t send. Try again in a minute, or email us at {email}.',
    network: 'Your inquiry didn’t send. Check your connection and try again, or email us at {email}.',
  },
} as const;

/**
 * The services a director can tick on the inquiry form: the eight services,
 * named as on /services, then "Other". The ids are what the form posts; they
 * are the service ids of lib/content/services.ts, and a test keeps the names
 * in step with lib/content/brand.ts. Add a new id to lib/validation/contact.ts
 * and lib/email/templates.ts too, or the emails will leave it out.
 */
export const INQUIRY_SERVICES = [
  { id: 'custom-music', label: 'Custom music' },
  { id: 'build-your-own', label: 'Build your own show' },
  { id: 'resale', label: 'Full show resale' },
  { id: 'drill', label: 'Custom drill' },
  { id: 'choreography', label: 'Choreography' },
  { id: 'aesthetic', label: 'Aesthetic design' },
  { id: 'coordination', label: 'Program coordination' },
  { id: 'judging', label: 'Judging' },
  { id: 'other', label: 'Other (tell us in the notes)' },
] as const;
