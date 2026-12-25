/**
 * A director's private build link is /my-show/<token>, and the token is the
 * only thing protecting the page. Analytics events carry URLs
 * (`$current_url`, `$pathname`, `$referrer`, …), so before an event leaves the
 * browser every string property has the token replaced. Pure.
 */
const PRIVATE_LINK = /(\/my-show\/)[A-Za-z0-9_-]{20,}/g

export const redactUrl = (value: string): string => value.replace(PRIVATE_LINK, '$1[private]')

export function redactPrivateLinks<E extends { properties?: Record<string, unknown>; $set?: Record<string, unknown>; $set_once?: Record<string, unknown> } | null>(
  event: E
): E {
  if (!event) return event
  for (const bag of [event.properties, event.$set, event.$set_once]) {
    if (!bag) continue
    for (const [key, value] of Object.entries(bag)) {
      if (typeof value === 'string' && value.includes('/my-show/')) bag[key] = redactUrl(value)
    }
  }
  return event
}
