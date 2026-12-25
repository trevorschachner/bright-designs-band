import { createHash, randomBytes } from 'crypto'
import { TOKEN_PATTERN } from '@/lib/validation/show-requests'

/**
 * The secret in a director's private link, /my-show/<token>.
 *
 * 32 random bytes, base64url (43 characters). Only its sha-256 is stored
 * (show_requests.token_hash): the page hashes the token from the URL and
 * looks the request up by the hash, so reading the database does not reveal
 * any link. Server-only.
 */
export function createToken(): { token: string; hash: string } {
  const token = randomBytes(32).toString('base64url')
  return { token, hash: hashToken(token) }
}

export function hashToken(token: string): string {
  return createHash('sha256').update(token).digest('hex')
}

/** The hash to look up, or null when the value cannot be one of our tokens. */
export function tokenHashOf(value: string | null | undefined): string | null {
  return value && TOKEN_PATTERN.test(value) ? hashToken(value) : null
}
