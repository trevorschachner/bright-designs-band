import { getPosthogClient } from './client';

/**
 * Server-side product events (see docs/observability.md for the catalogue).
 *
 * Call after the write has committed, never inside a transaction. `distinctId`
 * is the acting staff email when there is one, the visitor's own PostHog id
 * for `score.viewed`, otherwise 'server' (public routes such as the contact
 * form). Properties carry ids and enums only: no
 * submitter emails, names or message text.
 *
 * Never throws: observability must not turn a successful write into a failure.
 */
export type ServerEvents = {
  'show.saved': { showId: number; slug: string; created: boolean };
  'arrangement.saved': { arrangementId: number; showId: number | null };
  'upload.completed': { fileId: number; kind: string; isPublic: boolean; bucket: string };
  'contact.received': { type: string | null; source: string };
  /** A build was sent to the team (lib/build/notify.ts). Counts and ids only. */
  'show_request.submitted': { requestId: string; lines: number; newCustom: number; changes: number; fromDraft: boolean };
  'show_request.draft_saved': { requestId: string; lines: number };
  'show_request.updated': { requestId: string; field: 'status' | 'line' };
  /** A stamped perusal score was served (lib/scores/follow-up.ts). `referrer` is the page it was opened from. */
  'score.viewed': {
    arrangementId: number;
    arrangementTitle: string;
    showId: number | null;
    showSlug: string | null;
    showTitle: string | null;
    referrer: string | null;
  };
};

export async function trackServerEvent<N extends keyof ServerEvents>(
  name: N,
  properties: ServerEvents[N],
  distinctId?: string | null,
): Promise<void> {
  try {
    const posthog = getPosthogClient();
    if (!posthog) return;
    posthog.capture({
      distinctId: distinctId || 'server',
      event: name,
      properties: { source: 'server', ...properties },
    });
    // flushAt: 1 only starts the send; await so a serverless function does
    // not freeze before the event leaves.
    await posthog.flush();
  } catch (error) {
    console.error(`[trackServerEvent] failed to send ${name}`, error);
  }
}
