import { z } from 'zod'
import { contactSubmissionSchema } from './contact'

/** Who can ask for perusal scores (#99). The labels are what Attio and the inquiry row show. */
export const SCORE_ROLES = ['band_director', 'staff', 'student', 'other'] as const
export type ScoreRole = (typeof SCORE_ROLES)[number]
export const SCORE_ROLE_LABELS: Record<ScoreRole, string> = {
  band_director: 'Band director',
  staff: 'Staff',
  student: 'Student',
  other: 'Other',
}

const requiredLine = (max: number, message: string) =>
  z
    .string()
    .trim()
    .min(1, message)
    .max(max)
    .refine((value) => !/\p{Cc}/u.test(value), 'Line breaks and control characters are not allowed')

/**
 * The perusal score form (POST /api/scores/request). Name and school are
 * stamped on every page, so they are kept short enough to fit a footer.
 * Email, page trail, first touch, PostHog id and Turnstile token follow the
 * contact form's rules.
 */
export const scoreRequestSchema = contactSubmissionSchema
  .pick({ pageUrl: true, referrerUrl: true, firstTouch: true, posthogId: true, turnstileToken: true })
  .extend({
    name: requiredLine(100, 'Name is required'),
    email: contactSubmissionSchema.shape.email.transform((email) => email.toLowerCase()),
    school: requiredLine(150, 'School is required'),
    role: z.enum(SCORE_ROLES),
    termsAgreed: z.literal(true),
  })

export type ScoreRequest = z.infer<typeof scoreRequestSchema>
