import { createHmac, timingSafeEqual } from 'crypto'
import { z } from 'zod'
import { getScorePassSecret } from '@/lib/env.server'
import { SCORE_ROLES } from '@/lib/validation/score-request'

/**
 * The score pass (#102): a signed cookie saying who filled in the perusal
 * score form, good for 30 days in that browser. Server-only.
 *
 * Format: `<payload>.<signature>`, both base64url. The payload is JSON (who,
 * plus `exp` in epoch ms); the signature is HMAC-SHA256 over it with
 * SCORE_PASS_SECRET. The expiry is read from the signed payload, so keeping
 * the cookie longer than its Max-Age gains nothing. The payload is signed, not
 * encrypted: it holds only what the visitor typed about themselves, plus the
 * random browser id and their PostHog id.
 *
 * Without a secret of at least 32 characters, production issues no passes and
 * accepts none. Development and tests fall back to a fixed one.
 */

export const SCORE_PASS_COOKIE = 'bdb_score_pass'
const PASS_DAYS = 30
const PASS_SECONDS = PASS_DAYS * 24 * 60 * 60
const MIN_SECRET_LENGTH = 32
const DEV_SECRET = 'development-only-score-pass-secret'

const viewerSchema = z.object({
  name: z.string().min(1),
  /** Lower-case. */
  email: z.string().min(1),
  school: z.string().min(1),
  role: z.enum(SCORE_ROLES),
  /** Random id for the daily cap; kept when the same browser fills in the form again. */
  browserId: z.string().min(1),
  /** PostHog distinct id sent with the form, for when the analytics cookie is unreadable. */
  posthogId: z.string().optional(),
})

export type ScoreViewer = z.infer<typeof viewerSchema>

const payloadSchema = viewerSchema.extend({ exp: z.number() })

export class ScorePassSecretError extends Error {
  constructor() {
    super(`SCORE_PASS_SECRET is missing or shorter than ${MIN_SECRET_LENGTH} characters`)
  }
}

function usableSecret(secret: string | null): string | null {
  if (secret && secret.length >= MIN_SECRET_LENGTH) return secret
  return process.env.NODE_ENV === 'production' ? null : DEV_SECRET
}

const sign = (payload: string, secret: string) => createHmac('sha256', secret).update(`score-pass.${payload}`).digest()

/** The cookie value for `viewer`. Throws ScorePassSecretError in production without a secret. */
export function issueScorePass(viewer: ScoreViewer, now: Date = new Date(), secret: string | null = getScorePassSecret()): string {
  const key = usableSecret(secret)
  if (!key) throw new ScorePassSecretError()
  const payload = Buffer.from(JSON.stringify({ ...viewer, exp: now.getTime() + PASS_SECONDS * 1000 })).toString('base64url')
  return `${payload}.${sign(payload, key).toString('base64url')}`
}

/** Who the pass was issued to, or null when it is missing, tampered with, expired or unverifiable. */
export function readScorePass(
  value: string | undefined,
  now: Date = new Date(),
  secret: string | null = getScorePassSecret()
): ScoreViewer | null {
  const key = usableSecret(secret)
  const parts = value?.split('.') ?? []
  if (!key || parts.length !== 2) return null
  const [payload, signature] = parts
  const given = Buffer.from(signature, 'base64url')
  const expected = sign(payload, key)
  if (given.length !== expected.length || !timingSafeEqual(given, expected)) return null
  try {
    const { exp, ...viewer } = payloadSchema.parse(JSON.parse(Buffer.from(payload, 'base64url').toString('utf8')))
    return now.getTime() < exp ? viewer : null
  } catch {
    return null
  }
}

/** The Set-Cookie options, for `response.cookies.set()`. */
export const scorePassCookie = (value: string) => ({
  name: SCORE_PASS_COOKIE,
  value,
  httpOnly: true,
  // Safari drops Secure cookies on http://localhost.
  secure: process.env.NODE_ENV !== 'development',
  sameSite: 'lax' as const,
  path: '/',
  maxAge: PASS_SECONDS,
})
