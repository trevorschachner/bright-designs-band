import { eq } from 'drizzle-orm';
import { db } from '@/lib/database';
import { contactSubmissions } from '@/lib/database/schema';
import { getEnv } from '@/lib/env.server';
import { syncSubmissionToAttio, type AttioSubmission } from '@/lib/integrations/attio';
import { reportError } from '@/lib/observability/report-error';

const DEFAULT_DEAL_OWNER = 'trevor@brightdesigns.band';

/**
 * Syncs a stored form submission to Attio and records the outcome on its
 * `contact_submissions` row, so admin can show the Attio link or the failure.
 * Never rejects: a CRM outage must not fail the form.
 */
export async function syncStoredSubmissionToAttio(
  submissionId: number | undefined,
  submission: AttioSubmission
): Promise<void> {
  try {
    const env = getEnv();
    const result = await syncSubmissionToAttio(submission, {
      apiKey: env.ATTIO_API_KEY,
      ownerEmail: env.ATTIO_DEAL_OWNER_EMAIL ?? DEFAULT_DEAL_OWNER,
    });
    if (result.status === 'skipped') return;
    if (result.status === 'failed') {
      await reportError(new Error(result.error), { operation: 'syncSubmissionToAttio', submissionId });
    }
    if (submissionId === undefined) return;
    await db
      .update(contactSubmissions)
      .set(
        result.status === 'synced'
          ? { attioRecordUrl: result.recordUrl, attioError: null, attioSyncedAt: new Date() }
          : { attioError: result.error.slice(0, 1000), attioSyncedAt: new Date() }
      )
      .where(eq(contactSubmissions.id, submissionId));
  } catch (error) {
    await reportError(error, { operation: 'syncToAttio', submissionId });
  }
}
