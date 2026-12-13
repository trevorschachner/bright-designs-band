import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { sendEmail } from '@/lib/email/service';
import { generateContactEmailTemplate, generateCustomerConfirmationTemplate } from '@/lib/email/templates';
import { db } from '@/lib/database';
import { contactSubmissions } from '@/lib/database/schema';
import type { ServiceCategory } from '@/lib/email/types';
import { contactSubmissionSchema, toServiceCategories } from '@/lib/validation/contact';
import { consume, getClientIp } from '@/lib/rate-limit';
import { verifyTurnstile } from '@/lib/turnstile';
import { getEnv } from '@/lib/env.server';
import { trackServerEvent } from '@/lib/observability/events';
import { reportError } from '@/lib/observability/report-error';
import { syncSubmissionToAttio, type AttioSubmission } from '@/lib/integrations/attio';
import { getPublicSiteUrl } from '@/lib/env';
import { getResource } from '@/lib/services/resources';
import { eq } from 'drizzle-orm';
import { FREE_SHOW_PUBLIC_NAME, FREE_SHOW_TITLE, FREE_SHOW_TYPE, freeShowMessage, freeShowOpen } from '@/lib/free-show';

const RATE_LIMIT = { limit: 5, windowMinutes: 10 };

const ADMIN_EMAIL_FALLBACK = 'hello@brightdesigns.band';
const ADMIN_EMAIL_ADDRESS = 'hello@brightdesigns.band';
const getAdminRecipients = (): string[] => {
  const env = getEnv();
  if (env.ADMIN_EMAIL_ADDRESSES) return env.ADMIN_EMAIL_ADDRESSES;

  return (env.ADMIN_EMAIL ?? ADMIN_EMAIL_FALLBACK)
    .split(',')
    .map(email => email.trim())
    .filter(Boolean);
};

type SendEmailPayload = Parameters<typeof sendEmail>[0];

const DEFAULT_DEAL_OWNER = 'trevor@brightdesigns.band';

/**
 * Syncs to Attio and records the outcome on the stored row, so admin can show
 * the Attio link or the failure. Never rejects: a CRM outage must not fail
 * the form.
 */
async function syncToAttio(submissionId: number | undefined, submission: AttioSubmission): Promise<void> {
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

/**
 * Sends one email and says whether it went out. Never throws: the caller
 * decides, by what the visitor can fix, whether a failure fails the request.
 */
async function trySendEmail(payload: SendEmailPayload): Promise<{ ok: true } | { ok: false; error: string }> {
  try {
    const result = await sendEmail(payload);
    return result.success ? { ok: true } : { ok: false, error: result.error ?? 'unknown error' };
  } catch (error) {
    return { ok: false, error: error instanceof Error ? error.message : String(error) };
  }
}

/**
 * Records on the stored row whether the admin notification went out and any
 * email error, so /admin/inquiries can show it. Never rejects.
 */
async function recordEmailOutcome(
  submissionId: number,
  outcome: { emailSent: boolean; emailSentAt: Date | null; emailError: string | null }
): Promise<void> {
  try {
    await db.update(contactSubmissions).set(outcome).where(eq(contactSubmissions.id, submissionId));
  } catch (error) {
    await reportError(error, { operation: 'contact.recordEmailOutcome', submissionId });
  }
}

export async function POST(request: NextRequest) {
  try {
    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return NextResponse.json({ error: 'Bad request' }, { status: 400 });
    }
    // Validate everything before it leaves this process: `email` reaches both
    // a DB insert and sendEmail's `to:`.
    const validated = contactSubmissionSchema.safeParse(body);
    if (!validated.success) {
      return NextResponse.json(
        { error: 'Bad request', details: z.flattenError(validated.error) },
        { status: 400 }
      );
    }

    if (validated.data.type === FREE_SHOW_TYPE && !freeShowOpen()) {
      return NextResponse.json({ error: 'Entries are closed' }, { status: 400 });
    }

    // Order matters: the rate limit runs before Turnstile so a flood of bad
    // tokens cannot make us call Cloudflare without bound, and both run
    // before anything is stored or emailed.
    const ip = getClientIp(request.headers);
    const limit = await consume(ip, RATE_LIMIT);
    if (!limit.allowed) {
      return NextResponse.json(
        { error: 'Too many submissions. Please try again later.' },
        { status: 429, headers: { 'Retry-After': String(limit.retryAfterSeconds) } }
      );
    }

    // Read every field from the validated payload — reading passthrough
    // fields off the raw body is what made the schema's constraints decorative.
    // The Turnstile token is split off here so it is never persisted or
    // passed to an email template.
    const { turnstileToken, ...rest } = validated.data;
    if (!(await verifyTurnstile(turnstileToken, ip))) {
      return NextResponse.json({ error: 'Verification failed' }, { status: 400 });
    }

    const { name, email, type } = rest;

    // A guide request names the guide by id; its title comes from the
    // database, never from the client. Only an active, gated resource can be
    // requested this way.
    let guideTitle: string | undefined;
    if (type === 'resource_download') {
      const resource = rest.resourceId ? await getResource(String(rest.resourceId)) : null;
      if (!resource || !resource.isActive || !resource.requiresContactForm) {
        return NextResponse.json({ error: 'Unknown guide' }, { status: 400 });
      }
      guideTitle = resource.title;
    }
    const guideMessage = guideTitle ? `Requested "${guideTitle}" — please send it to them.` : undefined;
    // Free-show sign-ups carry their answers as separate fields; folding them
    // into the message is what stores, emails and syncs them.
    const isFreeShow = type === FREE_SHOW_TYPE;
    const message = isFreeShow ? freeShowMessage(rest) : rest.message;
    const showInterest = isFreeShow ? FREE_SHOW_TITLE : rest.showInterest;
    const formSource = typeof rest.source === 'string' ? rest.source : undefined;
    const submissionSource =
      formSource ||
      (type === 'resource_download'
        ? 'resource-download'
        : type || 'contact');

    // Save to database
    let stored = false;
    let submissionId: number | undefined;
    try {
      const [row] = await db.insert(contactSubmissions).values({
        firstName: name?.split(' ')?.[0] || name || 'Friend',
        lastName: name?.split(' ')?.slice(1).join(' ') || '',
        email,
        phone: rest.phone || null,
        service: guideTitle ?? (isFreeShow ? FREE_SHOW_TITLE : ((rest.services?.length ? rest.services.join(', ') : (type || 'General Contact')))),
        // The inquiry form's only free-text box ("Notes or questions") posts
        // as `instrumentation`; the email and Attio show it under that name,
        // so only the stored row folds it into `message`.
        message:
          [message, rest.instrumentation].filter((part) => part?.trim()).join('\n\n') ||
          guideMessage ||
          '',
        source: submissionSource,
        status: 'new',
        ipAddress: ip,
        userAgent: request.headers.get('user-agent') || 'unknown',
        school: rest.school || null,
        pageUrl: rest.pageUrl ?? null,
        referrerUrl: rest.referrerUrl ?? null,
      }).returning({ id: contactSubmissions.id });
      submissionId = row?.id;
      stored = true;
    } catch (dbError) {
      // Carry on: the admin email below becomes the only record, marked
      // [NOT SAVED]. If that fails too the request fails (see below).
      await reportError(dbError, { operation: 'contact.insert', type });
    }
    // Only the form type and source: never the submitter's email or name.
    if (stored) await trackServerEvent('contact.received', { type: type ?? null, source: submissionSource });

    // Started now so it runs alongside the emails; awaited before responding
    // so the serverless function is not frozen mid-sync.
    const attio = syncToAttio(submissionId, {
      kind: type === 'resource_download' ? 'resource_download' : 'inquiry',
      email,
      firstName: name?.split(' ')?.[0] || name || '',
      lastName: name?.split(' ')?.slice(1).join(' ') || '',
      phone: rest.phone,
      school: rest.school,
      role: rest.role,
      showInterest: guideTitle ?? showInterest,
      bandSize: rest.bandSize,
      abilityLevel: rest.abilityLevel,
      instrumentation: rest.instrumentation,
      services: rest.services,
      message: guideMessage ?? message,
      referralSource: rest.referralSource,
      referralBandDirector: rest.referralBandDirector,
      pageUrl: rest.pageUrl,
      referrerUrl: rest.referrerUrl,
      firstTouch: rest.firstTouch,
      posthogId: rest.posthogId,
      submissionId,
      siteUrl: getPublicSiteUrl(),
    });

    try {
      // Each branch builds the staff notification and, where there is one,
      // the visitor's confirmation. Sending is shared below, so the error
      // policy is the same for every form.
      const firstName = name?.split(' ')?.[0] || name || 'Friend';
      const lastName = name?.split(' ')?.slice(1).join(' ') || '';
      let admin: SendEmailPayload;
      let confirmation: SendEmailPayload | undefined;

      if (type === 'inquiry') {
        const services = toServiceCategories(rest.services);
        const emailData = {
          firstName,
          lastName,
          email,
          phone: rest.phone,
          school: rest.school,
          showInterest: rest.showInterest,
          bandSize: rest.bandSize,
          abilityLevel: rest.abilityLevel,
          instrumentation: rest.instrumentation,
          services,
          message: message || '',
          source: submissionSource,
          referralSource: rest.referralSource,
          referralBandDirector: rest.referralBandDirector,
          pageUrl: rest.pageUrl,
          referrerUrl: rest.referrerUrl,
        };
        admin = {
          to: getAdminRecipients(),
          subject: `New Show Inquiry from ${name || 'Unknown'}`,
          ...generateContactEmailTemplate(emailData),
          replyTo: email,
        };
        confirmation = {
          to: email,
          subject: 'We got your show inquiry!',
          replyTo: ADMIN_EMAIL_ADDRESS,
          ...generateCustomerConfirmationTemplate(emailData, 'inquiry'),
        };
      } else if (type === 'resource_download') {
        const resourceServices: ServiceCategory[] = ['guide'];
        const emailData = {
          firstName,
          lastName,
          email,
          school: rest.school,
          role: rest.role,
          services: resourceServices,
          message: guideMessage ?? '',
          source: submissionSource,
          pageUrl: rest.pageUrl,
          referrerUrl: rest.referrerUrl,
        };
        // Staff send the guide by hand, so there is no visitor confirmation.
        admin = {
          to: getAdminRecipients(),
          subject: `Guide request: ${guideTitle} - ${name || 'Unknown'}`,
          ...generateContactEmailTemplate(emailData),
          replyTo: email,
        };
      } else if (isFreeShow) {
        const emailData = {
          firstName,
          lastName,
          email,
          school: rest.school,
          showInterest,
          bandSize: rest.bandSize,
          services: [],
          message: message || '',
          source: submissionSource,
          pageUrl: rest.pageUrl,
          referrerUrl: rest.referrerUrl,
        };
        admin = {
          to: getAdminRecipients(),
          subject: `${FREE_SHOW_TITLE} entry from ${name || 'Unknown'}`,
          ...generateContactEmailTemplate(emailData),
          replyTo: email,
        };
        confirmation = {
          to: email,
          subject: `You're entered in the ${FREE_SHOW_PUBLIC_NAME}!`,
          replyTo: ADMIN_EMAIL_ADDRESS,
          ...generateCustomerConfirmationTemplate(emailData, 'free_show_signup'),
        };
      } else {
        const services = toServiceCategories(rest.services);
        const emailData = {
          firstName,
          lastName,
          email,
          phone: rest.phone,
          school: rest.school,
          showInterest: rest.showInterest,
          services,
          message: message || '',
          source: submissionSource,
          referralSource: rest.referralSource,
          referralBandDirector: rest.referralBandDirector,
          pageUrl: rest.pageUrl,
          referrerUrl: rest.referrerUrl,
        };
        admin = {
          to: getAdminRecipients(),
          subject: `New Contact from ${name || 'Unknown'}`,
          ...generateContactEmailTemplate(emailData),
          replyTo: email,
        };
        confirmation = {
          to: email,
          subject: 'We got your message!',
          replyTo: ADMIN_EMAIL_ADDRESS,
          ...generateCustomerConfirmationTemplate(emailData, 'contact'),
        };
      }

      // Error policy: never report success when neither the row nor the
      // admin email exists. Once the row is stored, an email failure is
      // reported and recorded on the row, and the visitor still gets 200 —
      // a retry would only duplicate the row, the email and the Attio note.
      if (!stored) admin = { ...admin, subject: `[NOT SAVED] ${admin.subject}` };
      const adminResult = await trySendEmail(admin);
      if (!adminResult.ok) {
        await reportError(new Error(`Admin notification failed: ${adminResult.error}`), {
          operation: 'contact.adminEmail',
          type,
          submissionId,
          stored,
        });
        if (!stored) {
          return NextResponse.json(
            { error: 'Something went wrong. Please try again later.' },
            { status: 500 }
          );
        }
      }

      // A failed confirmation (a typo'd address, a bad domain) never fails
      // the request: the inquiry reached us.
      const confirmationResult = confirmation ? await trySendEmail(confirmation) : undefined;
      if (confirmationResult && !confirmationResult.ok) {
        await reportError(new Error(`Customer confirmation failed: ${confirmationResult.error}`), {
          operation: 'contact.confirmationEmail',
          type,
          submissionId,
        });
      }

      if (stored && submissionId !== undefined) {
        const errors = [
          adminResult.ok ? undefined : `admin: ${adminResult.error}`,
          confirmationResult && !confirmationResult.ok ? `confirmation: ${confirmationResult.error}` : undefined,
        ].filter(Boolean);
        await recordEmailOutcome(submissionId, {
          emailSent: adminResult.ok,
          emailSentAt: adminResult.ok ? new Date() : null,
          emailError: errors.length ? errors.join('; ').slice(0, 1000) : null,
        });
      }
    } finally {
      await attio;
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('[contact] Error processing contact form:', error);
    return NextResponse.json(
      { error: 'Something went wrong. Please try again later.' },
      { status: 500 }
    );
  }
}
