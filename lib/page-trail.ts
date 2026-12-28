'use client';

/**
 * Remembers where a visitor has been in this tab, so a contact submission can
 * say which page it was sent from and which page led there. A director who
 * clicks "Contact" on a show page and submits on /contact is traced back to
 * the show page.
 *
 * In-site pages are kept as paths. The first page of a visit falls back to
 * document.referrer (Google, Instagram, an email link). sessionStorage can be
 * missing (private mode, blocked storage); every access is guarded and the
 * form still submits without a trail.
 */

import { trackClientEvent } from '@/lib/observability/track';

const CURRENT_KEY = 'bd:page-trail:current';
const PREVIOUS_KEY = 'bd:page-trail:previous';
const FIRST_TOUCH_KEY = 'bd:first-touch';

/**
 * A visitor's first visit to the site, kept across visits (localStorage) so an
 * inquiry weeks later still says what originally brought them. Written once,
 * never overwritten. Sent with every contact submission and recorded on the
 * Attio deal (lib/attribution.ts).
 */
export type StoredFirstTouch = {
  /** External page that sent them; absent for a typed URL or bookmark. */
  referrer?: string;
  /** First page they landed on, path and query. */
  landingUrl: string;
  utmSource?: string;
  utmMedium?: string;
  utmCampaign?: string;
};

function persistent(): Storage | null {
  try {
    return typeof window === 'undefined' ? null : window.localStorage;
  } catch {
    return null;
  }
}

function storage(): Storage | null {
  try {
    return typeof window === 'undefined' ? null : window.sessionStorage;
  } catch {
    return null;
  }
}

function here(): string {
  return `${window.location.pathname}${window.location.search}`;
}

/** Call on every navigation (PageTrailRecorder does). */
export function recordPage(path: string = here()): void {
  rememberFirstTouch();
  const store = storage();
  if (!store) return;
  try {
    const current = store.getItem(CURRENT_KEY);
    if (current === path) return;
    if (current) store.setItem(PREVIOUS_KEY, current);
    store.setItem(CURRENT_KEY, path);
  } catch {
    // Quota or blocked storage: tracing is best-effort.
  }
}

/** The page a form is on, and the page before it (or the external referrer). */
export function pageTrail(): { pageUrl?: string; referrerUrl?: string } {
  if (typeof window === 'undefined') return {};
  const pageUrl = here();
  let previous: string | null = null;
  try {
    const store = storage();
    // Only trust "previous" when "current" is this page; otherwise the trail
    // is stale (another tab, storage cleared mid-visit).
    if (store?.getItem(CURRENT_KEY) === pageUrl) previous = store.getItem(PREVIOUS_KEY);
  } catch {
    previous = null;
  }
  const referrerUrl = previous ?? externalReferrer();
  return { pageUrl, ...(referrerUrl ? { referrerUrl } : {}) };
}

function rememberFirstTouch(): void {
  const store = persistent();
  if (!store) return;
  try {
    if (store.getItem(FIRST_TOUCH_KEY)) return;
    const params = new URLSearchParams(window.location.search);
    const utm = (key: string) => params.get(key)?.slice(0, 200) || undefined;
    const ref = externalReferrer();
    const touch: StoredFirstTouch = {
      landingUrl: here().slice(0, 1000),
      // Only an off-site page counts; an in-site referrer means the trail
      // started before storage was available.
      ...(ref && !ref.startsWith('/') ? { referrer: ref.slice(0, 1000) } : {}),
      ...(utm('utm_source') ? { utmSource: utm('utm_source') } : {}),
      ...(utm('utm_medium') ? { utmMedium: utm('utm_medium') } : {}),
      ...(utm('utm_campaign') ? { utmCampaign: utm('utm_campaign') } : {}),
    };
    store.setItem(FIRST_TOUCH_KEY, JSON.stringify(touch));
  } catch {
    // Blocked storage: attribution is best-effort.
  }
}

/** The visitor's first visit, if this browser recorded one. */
export function firstTouch(): StoredFirstTouch | undefined {
  try {
    const raw = persistent()?.getItem(FIRST_TOUCH_KEY);
    if (!raw) return undefined;
    const parsed = JSON.parse(raw) as StoredFirstTouch;
    return typeof parsed?.landingUrl === 'string' ? parsed : undefined;
  } catch {
    return undefined;
  }
}

/** PostHog's id for this visitor, when PostHog is running; links the deal to their history. */
async function posthogId(): Promise<string | undefined> {
  try {
    const { default: posthog } = await import('posthog-js');
    return posthog.__loaded ? posthog.get_distinct_id() : undefined;
  } catch {
    return undefined;
  }
}

function externalReferrer(): string | undefined {
  const ref = document.referrer;
  if (!ref) return undefined;
  try {
    const url = new URL(ref);
    return url.origin === window.location.origin ? `${url.pathname}${url.search}` : ref;
  } catch {
    return undefined;
  }
}

/**
 * Where this visitor came from, for a form that does not post to /api/contact
 * (the show builder's Server Actions): the page trail, the first touch and the
 * PostHog id, each only when known.
 */
export async function visitorAttribution(): Promise<{
  pageUrl?: string;
  referrerUrl?: string;
  firstTouch?: StoredFirstTouch;
  posthogId?: string;
}> {
  const touch = firstTouch();
  const visitorId = await posthogId();
  return {
    ...pageTrail(),
    ...(touch ? { firstTouch: touch } : {}),
    ...(visitorId ? { posthogId: visitorId } : {}),
  };
}

/**
 * POSTs a contact-form payload with the page trail, the visitor's first touch
 * and their PostHog id attached. Every form that posts to /api/contact goes
 * through here.
 */
export async function postContact(payload: Record<string, unknown>): Promise<Response> {
  const touch = firstTouch();
  const visitorId = await posthogId();
  const response = await fetch('/api/contact', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      ...payload,
      ...pageTrail(),
      ...(touch ? { firstTouch: touch } : {}),
      ...(visitorId ? { posthogId: visitorId } : {}),
    }),
  });
  // The conversion event for the inquiry funnel: fired in the browser so it
  // carries the visitor's traffic source. Only on success.
  if (response.ok) {
    trackClientEvent('contact.submitted', {
      type: typeof payload.type === 'string' ? payload.type : null,
      source: typeof payload.source === 'string' ? payload.source : null,
    });
  }
  return response;
}
