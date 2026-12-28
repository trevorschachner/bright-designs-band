import { z } from 'zod'
import { ARRANGEMENT_SCENES, GRADE_BANDS } from './enums'

/**
 * Build a Show (#84, #85): the shapes shared by the browser cart
 * (lib/build/cart.ts), the public submit action (lib/build/requests.ts), the
 * stored rows (show_requests, show_request_items) and the admin actions.
 * Pure: zod only, safe in the browser bundle.
 */

/** Movements in one build. "Over 4" is only a gentle warning; this is the hard stop. */
export const MAX_LINES = 12

// ---------------------------------------------------------------------------
// Change requests on one movement
// ---------------------------------------------------------------------------

export const CHANGE_KINDS = ['resize', 'range', 'length', 'instrumentation', 'percussion', 'transition', 'other'] as const
export type ChangeKind = (typeof CHANGE_KINDS)[number]

export const CHANGE_LABELS: Record<ChangeKind, { label: string; hint: string }> = {
  resize: { label: 'Fit it to our band size', hint: 'How many players, and which parts need doubling or thinning?' },
  range: { label: 'Change the key or ranges', hint: 'Which sections need it lower, higher or in another key?' },
  length: { label: 'Cut it or extend it', hint: 'About how long should it be, and what would you keep?' },
  instrumentation: { label: 'Add or remove a section, or feature a soloist', hint: 'Which instrument, and where?' },
  percussion: { label: 'Change the percussion', hint: 'Battery, front ensemble, or both? What should change?' },
  transition: { label: 'Change how it connects to the next movement', hint: 'Into or out of which movement?' },
  other: { label: 'Something else', hint: 'Tell us what you have in mind.' },
}

const text = (max: number) => z.string().trim().max(max)

export const changeSchema = z.object({ kind: z.enum(CHANGE_KINDS), note: text(1000) }).strict()
export type ChangeRequest = z.infer<typeof changeSchema>

const changesSchema = z
  .array(changeSchema)
  .max(CHANGE_KINDS.length)
  .refine((list) => new Set(list.map((c) => c.kind)).size === list.length, 'Each kind of change can be asked for once')

// ---------------------------------------------------------------------------
// Statuses
// ---------------------------------------------------------------------------

export const REQUEST_STATUSES = ['draft', 'submitted', 'in_review', 'quoted', 'accepted', 'declined', 'archived'] as const
export type RequestStatus = (typeof REQUEST_STATUSES)[number]

/** What the team can set by hand. A request leaves `draft` only when the director sends it. */
export const STAFF_STATUSES = ['submitted', 'in_review', 'quoted', 'accepted', 'declined', 'archived'] as const

/** How each status reads to the director on their private page, and to the team in admin. */
export const REQUEST_STATUS_LABELS: Record<RequestStatus, { label: string; director: string }> = {
  draft: { label: 'Draft', director: 'This is a saved draft. We have not seen it yet: send it when you are ready.' },
  submitted: { label: 'Sent', director: 'We have your build. One of us will write back with questions or a quote.' },
  in_review: { label: 'In review', director: 'We are going through each movement now.' },
  quoted: { label: 'Quoted', director: 'We sent you a quote. Reply to that email with any questions.' },
  accepted: { label: 'Accepted', director: 'You are on our calendar. We will be in touch about next steps.' },
  declined: { label: 'Closed', director: 'This build is closed. Write to us if you would like to pick it back up.' },
  archived: { label: 'Archived', director: '' },
}

export const LINE_STATUSES = ['pending', 'accepted', 'needs_quote', 'not_possible'] as const
export type LineStatus = (typeof LINE_STATUSES)[number]

export const LINE_STATUS_LABELS: Record<LineStatus, string> = {
  pending: 'Waiting on us',
  accepted: 'Good to go',
  needs_quote: 'Needs a quote',
  not_possible: 'Not available',
}

// ---------------------------------------------------------------------------
// The plan: who is asking and what their band is
// ---------------------------------------------------------------------------

export const BUILD_SERVICES = ['winds', 'percussion', 'sound-design', 'drill', 'choreography', 'coordination'] as const
export type BuildService = (typeof BUILD_SERVICES)[number]

export const BUILD_SERVICE_LABELS: Record<BuildService, { label: string; hint?: string }> = {
  winds: { label: 'Wind arranging' },
  percussion: { label: 'Percussion arranging' },
  'sound-design': { label: 'Sound design' },
  drill: { label: 'Drill', hint: 'Its own custom job, quoted separately' },
  choreography: { label: 'Choreography' },
  coordination: { label: 'Program coordination' },
}

export const BAND_SECTIONS = ['winds', 'battery', 'frontEnsemble', 'guard'] as const
export type BandSection = (typeof BAND_SECTIONS)[number]
export const BAND_SECTION_LABELS: Record<BandSection, string> = {
  winds: 'Winds',
  battery: 'Battery',
  frontEnsemble: 'Front ensemble',
  guard: 'Color guard',
}

const headcount = z.number().int().min(0).max(999).nullable()

export const bandSizeSchema = z
  .object({ winds: headcount, battery: headcount, frontEnsemble: headcount, guard: headcount })
  .strict()
export type BandSize = z.infer<typeof bandSizeSchema>

export const EMPTY_BAND_SIZE: BandSize = { winds: null, battery: null, frontEnsemble: null, guard: null }

/** An address that reaches `sendEmail`'s `to:`; a CR or LF in it is header injection. */
const emailSchema = z
  .string()
  .trim()
  .max(320)
  .email('Enter a valid email address')
  .refine((value) => !/[\r\n]/.test(value), 'Enter a valid email address')

/**
 * The plan as the cart keeps it: every field present, nothing required yet,
 * so a half-filled form survives a reload.
 */
export const planSchema = z
  .object({
    name: text(200),
    email: text(320),
    directorRole: text(128),
    school: text(200),
    /** The fall the show is for, "2027". */
    season: z.string().regex(/^20\d\d$/),
    bandSize: bandSizeSchema,
    level: z.enum(GRADE_BANDS).nullable(),
    services: z.array(z.enum(BUILD_SERVICES)).max(BUILD_SERVICES.length),
    /** Free text on purpose: "7:30", "about 8 minutes". */
    targetRuntime: text(40),
    /** `YYYY-MM-DD`, or empty. */
    deadline: z.union([z.literal(''), z.string().regex(/^\d{4}-\d{2}-\d{2}$/)]),
    notes: text(5000),
  })
  .strict()
export type BuildPlan = z.infer<typeof planSchema>

/** What sending needs: a name, an address and a school. Everything else is optional. */
const submitPlanSchema = planSchema.extend({
  name: text(200).min(1, 'Enter your name'),
  email: emailSchema,
  school: text(200).min(1, 'Enter your school or group'),
})

/** A draft only needs somewhere to send the link. */
const draftPlanSchema = planSchema.extend({ email: emailSchema })

// ---------------------------------------------------------------------------
// Lines as the server accepts them
// ---------------------------------------------------------------------------

/** An http(s) link, or nothing. Anything else (`javascript:`, bare text) is refused. */
const optionalLink = z
  .string()
  .trim()
  .max(500)
  .refine((value) => {
    if (!value) return true
    try {
      const { protocol } = new URL(value)
      return protocol === 'http:' || protocol === 'https:'
    } catch {
      return false
    }
  }, 'Paste a full link that starts with https://')

/**
 * A catalog arrangement. Only its id is trusted: the title, show and length
 * are re-read from the database when the request is stored.
 */
export const arrangementLineInputSchema = z
  .object({
    kind: z.literal('arrangement'),
    arrangementId: z.number().int().positive(),
    /** Set when it came in through "Use this whole show". */
    fromShowId: z.number().int().positive().nullable(),
    changes: changesSchema,
  })
  .strict()

/** Music we would write new. No uploads: a title, who it is by, and an optional link. */
export const newCustomBriefSchema = z
  .object({
    songTitle: text(200).min(1, 'Enter the song or piece'),
    artist: text(200),
    link: optionalLink,
    notes: text(2000),
    role: z.enum(ARRANGEMENT_SCENES).nullable(),
  })
  .strict()
export type NewCustomBrief = z.infer<typeof newCustomBriefSchema>

export const newCustomLineInputSchema = newCustomBriefSchema.extend({ kind: z.literal('new_custom') }).strict()

export const lineInputSchema = z.discriminatedUnion('kind', [arrangementLineInputSchema, newCustomLineInputSchema])
export type LineInput = z.infer<typeof lineInputSchema>

/** The token in a `/my-show/<token>` link: 32 random bytes, base64url. */
export const TOKEN_PATTERN = /^[A-Za-z0-9_-]{43}$/

const optionalTrace = z.string().max(2048).optional().catch(undefined)

/**
 * Where the visitor came from (lib/page-trail.ts), for the Attio deal.
 * Malformed values are dropped, never rejected: attribution must not fail a
 * genuine request.
 */
export const attributionSchema = z
  .object({
    pageUrl: optionalTrace,
    referrerUrl: optionalTrace,
    firstTouch: z
      .object({
        referrer: optionalTrace,
        landingUrl: optionalTrace,
        utmSource: z.string().max(200).optional().catch(undefined),
        utmMedium: z.string().max(200).optional().catch(undefined),
        utmCampaign: z.string().max(200).optional().catch(undefined),
      })
      .optional()
      .catch(undefined),
    posthogId: z
      .string()
      .regex(/^[A-Za-z0-9_.:-]{1,200}$/)
      .optional()
      .catch(undefined),
  })
  .optional()
  .catch(undefined)
export type RequestAttribution = z.infer<typeof attributionSchema>

const requestInput = <P extends z.ZodType>(plan: P) =>
  z
    .object({
      lines: z.array(lineInputSchema).min(1, 'Add at least one movement').max(MAX_LINES),
      plan,
      /** The draft this replaces, when the director is still editing one. */
      draftToken: z.string().regex(TOKEN_PATTERN).nullable(),
      attribution: attributionSchema,
      // Verified server-side before anything is stored or sent; never persisted.
      turnstileToken: z.string().max(2048),
    })
    .strict()
    .superRefine((value, ctx) => {
      const ids = value.lines.flatMap((line) => (line.kind === 'arrangement' ? [line.arrangementId] : []))
      if (new Set(ids).size !== ids.length) {
        ctx.addIssue({ code: 'custom', path: ['lines'], message: 'The same arrangement is in the build twice' })
      }
    })

export const submitRequestSchema = requestInput(submitPlanSchema)
export const draftRequestSchema = requestInput(draftPlanSchema)
export type ShowRequestInput = z.infer<typeof submitRequestSchema>

// ---------------------------------------------------------------------------
// Admin actions (lib/actions/show-requests.ts)
// ---------------------------------------------------------------------------

const requestId = z.string().uuid()

export const updateRequestStatusSchema = z
  .object({ id: requestId, status: z.enum(STAFF_STATUSES), updatedAt: z.string().min(1) })
  .strict()

export const updateRequestItemSchema = z
  .object({
    requestId,
    itemId: z.number().int().positive(),
    lineStatus: z.enum(LINE_STATUSES),
    /** The director reads this on their page. */
    clientNote: text(2000),
    /** Staff only. */
    internalNote: text(2000),
    updatedAt: z.string().min(1),
  })
  .strict()

export const retryAttioSchema = z.object({ id: requestId }).strict()

export type UpdateRequestStatusInput = z.infer<typeof updateRequestStatusSchema>
export type UpdateRequestItemInput = z.infer<typeof updateRequestItemSchema>
