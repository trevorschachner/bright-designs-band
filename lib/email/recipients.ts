import { getEnv } from '@/lib/env.server'

/** The address visitors reply to, and the fallback for staff notifications. */
export const TEAM_REPLY_ADDRESS = 'hello@brightdesigns.band'

/**
 * Who gets staff notifications (a contact-form submission, a show build):
 * ADMIN_EMAIL_ADDRESSES, else the comma-separated ADMIN_EMAIL, else
 * hello@brightdesigns.band.
 */
export function getAdminRecipients(): string[] {
  const env = getEnv()
  if (env.ADMIN_EMAIL_ADDRESSES) return env.ADMIN_EMAIL_ADDRESSES

  return (env.ADMIN_EMAIL ?? TEAM_REPLY_ADDRESS)
    .split(',')
    .map((email) => email.trim())
    .filter(Boolean)
}
