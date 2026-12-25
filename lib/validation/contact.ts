import { z } from 'zod'
import type { ServiceCategory } from '@/lib/email/types'

/**
 * Public contact-form payload.
 *
 * The handler previously destructured the raw body and passed `email` into
 * both a database insert and `sendEmail`'s `to:` field with no checks at all.
 * The newline guard matters specifically for that second use: an address
 * containing CR/LF is a header-injection vector.
 *
 * Every scalar the handler reads is modelled here. An earlier version declared
 * only some of them while the handler still read the rest off the raw body,
 * which made those constraints decorative — a non-string `phone` reached the
 * insert, threw, and was swallowed by the handler's catch, so the endpoint
 * reported success on a submission it never stored.
 */
const noControlChars = (value: string) => !/[\r\n]/.test(value)

const optionalText = (max: number) => z.string().trim().max(max).optional()

/**
 * Where a submission came from, as something safe to store and show in admin:
 * an in-site path stays a path (`/shows/hive-mind?x=1`); an external page
 * keeps only its origin and path (no query, which can carry tokens); anything
 * else (`javascript:`, protocol-relative, garbage) is dropped.
 */
export function traceUrl(value: string | undefined): string | undefined {
  const v = value?.trim()
  if (!v || /[\r\n]/.test(v)) return undefined
  if (v.startsWith('/') && !v.startsWith('//')) return v.slice(0, 1000)
  try {
    const url = new URL(v)
    if (url.protocol !== 'http:' && url.protocol !== 'https:') return undefined
    return `${url.origin}${url.pathname}`.slice(0, 1000)
  } catch {
    return undefined
  }
}

const optionalTraceUrl = z.string().max(2048).optional().transform(traceUrl)

export const contactSubmissionSchema = z.object({
  // name and message are optional in practice: the resource-download flow
  // posts without them and the handler substitutes defaults.
  name: optionalText(200),
  email: z
    .string()
    .trim()
    .max(320)
    .email('A valid email address is required')
    .refine(noControlChars, 'Email must not contain line breaks'),
  message: optionalText(10000),
  type: optionalText(64),
  source: optionalText(128),
  phone: optionalText(64),
  school: optionalText(200),
  role: optionalText(128),
  showInterest: optionalText(500),
  bandSize: optionalText(64),
  abilityLevel: optionalText(64),
  instrumentation: optionalText(1000),
  referralSource: optionalText(200),
  referralBandDirector: optionalText(200),
  // 2027 Indoor Winds Free Show sign-up (lib/free-show.ts).
  location: optionalText(200),
  programBenefit: optionalText(5000),
  recentChallenges: optionalText(5000),
  usedDesignGroup: z.enum(['yes', 'no']).optional(),
  previousDesignGroup: optionalText(200),
  // This feeds the email templates, which type it as ServiceCategory[].
  // Validating the element type here is what lets the handler pass it
  // through without a cast.
  services: z.array(z.string()).max(50).optional(),
  // Which gated guide a `resource_download` asks for. The handler looks the
  // resource up by id and uses its stored title; a client-sent title is
  // never read (it is stripped here).
  resourceId: z.number().int().positive().optional(),
  // The page the form was sent from and the one before it (lib/page-trail.ts).
  pageUrl: optionalTraceUrl,
  referrerUrl: optionalTraceUrl,
  // The visitor's first visit (lib/page-trail.ts firstTouch), for the Attio
  // deal's web-attribution fields. Malformed or oversized values are dropped
  // rather than rejected: attribution must never 400 a genuine enquiry.
  firstTouch: z
    .object({
      referrer: optionalTraceUrl,
      landingUrl: optionalTraceUrl,
      utmSource: optionalText(200),
      utmMedium: optionalText(200),
      utmCampaign: optionalText(200),
    })
    .optional()
    .catch(undefined),
  // PostHog distinct id: a UUID-like token. Anything else is dropped.
  posthogId: z
    .string()
    .regex(/^[A-Za-z0-9_.:-]{1,200}$/)
    .optional()
    .catch(undefined),
  // Cloudflare Turnstile response from the widget. Required on every form
  // that posts here; verified server-side before anything is stored or sent.
  // Stripped by the handler before persistence or email.
  turnstileToken: z.string().min(1).max(2048),
})

export type ContactSubmission = z.infer<typeof contactSubmissionSchema>

/**
 * The email templates narrow `services` to ServiceCategory. Unknown values are
 * dropped rather than rejected: a new option on the form should not 400 a
 * genuine enquiry, and the templates render whatever survives.
 */
const SERVICE_CATEGORIES = new Set<string>([
  // The inquiry form's current options (lib/content/contact.ts); 'drill', 'choreography' and 'other' are below.
  'custom-music', 'build-your-own', 'resale', 'aesthetic', 'coordination', 'judging',
  // Ids from earlier versions of the forms, still accepted.
  'existing-show-purchase', 'custom-show-creation', 'music-arranging', 'music-licensing',
  'drill-design', 'choreography', 'visual-design', 'costume-consultation', 'wind-arranging',
  'program-coordination', 'drill', 'show-consultation', 'rehearsal-support', 'audio-production',
  'video-production', 'copyright', 'percussion', 'solos', 'visual-technique-guide',
  'collaboration', 'other',
])

export function toServiceCategories(values: string[] | undefined): ServiceCategory[] {
  return (values ?? []).filter((v): v is ServiceCategory => SERVICE_CATEGORIES.has(v))
}
