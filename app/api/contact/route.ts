import { NextRequest, NextResponse } from 'next/server';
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

async function sendEmailOrThrow(
  payload: SendEmailPayload,
  context: string
): Promise<void> {
  const result = await sendEmail(payload);
  if (!result.success) {
    console.error(`[contact] Failed to send ${context}: ${result.error}`);
    throw new Error(`Failed to send ${context}.`);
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
        { error: 'Bad request', details: validated.error.flatten() },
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
        service: type === 'resource_download' ? 'Visual Technique Guide Download' : isFreeShow ? FREE_SHOW_TITLE : ((rest.services?.length ? rest.services.join(', ') : (type || 'General Contact'))),
        // The inquiry form's only free-text box ("Notes or questions") posts
        // as `instrumentation`; the email and Attio show it under that name,
        // so only the stored row folds it into `message`.
        message:
          [message, rest.instrumentation].filter((part) => part?.trim()).join('\n\n') ||
          (type === 'resource_download' ? 'Resource Download Request' : ''),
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
      console.error('Failed to save contact submission to database:', dbError);
      // Continue to send email even if DB save fails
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
      showInterest,
      bandSize: rest.bandSize,
      abilityLevel: rest.abilityLevel,
      instrumentation: rest.instrumentation,
      services: rest.services,
      message,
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
      if (type === 'inquiry') {
        // Build a plain email using our templates module
        const subject = `New Show Inquiry from ${name || 'Unknown'}`;
        const services = toServiceCategories(rest.services);

        const emailData = {
          firstName: name?.split(' ')?.[0] || name || 'Friend',
          lastName: name?.split(' ')?.slice(1).join(' ') || '',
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

        const { html, text } = generateContactEmailTemplate(emailData);

        await sendEmailOrThrow({
          to: getAdminRecipients(),
          subject,
          html,
          text,
          replyTo: email,
        }, 'admin inquiry notification');

        const confirmation = generateCustomerConfirmationTemplate(emailData, 'inquiry');

        await sendEmailOrThrow({
          to: email,
          subject: 'We got your show inquiry!',
          replyTo: ADMIN_EMAIL_ADDRESS,
          html: confirmation.html,
          text: confirmation.text,
        }, 'customer inquiry confirmation');

      } else if (type === 'resource_download') {
        const subject = `Guide request: Visual Technique Guide - ${name || 'Unknown'}`;
        const resourceServices: ServiceCategory[] = ['visual-technique-guide'];
      
        const emailData = {
          firstName: name?.split(' ')?.[0] || name || 'Friend',
          lastName: name?.split(' ')?.slice(1).join(' ') || '',
          email,
          school: rest.school,
          role: rest.role, // Capture role if provided
          services: resourceServices,
          message: 'Requested the Visual Technique Guide — please send it to them.',
          source: submissionSource,
          pageUrl: rest.pageUrl,
          referrerUrl: rest.referrerUrl,
        };

        const { html, text } = generateContactEmailTemplate(emailData);

        // Notification to admin
        await sendEmailOrThrow({
          to: getAdminRecipients(),
          subject,
          html,
          text,
          replyTo: email,
        }, 'admin guide request notification');

        // We could send a specific confirmation/download link email to the user here if we wanted
        // For now, we'll stick to just the notification to admin as requested ("get an internal notification")

      } else if (isFreeShow) {
        const subject = `${FREE_SHOW_TITLE} entry from ${name || 'Unknown'}`;

        const emailData = {
          firstName: name?.split(' ')?.[0] || name || 'Friend',
          lastName: name?.split(' ')?.slice(1).join(' ') || '',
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

        const { html, text } = generateContactEmailTemplate(emailData);

        await sendEmailOrThrow({
          to: getAdminRecipients(),
          subject,
          html,
          text,
          replyTo: email,
        }, 'admin free show entry notification');

        const confirmation = generateCustomerConfirmationTemplate(emailData, 'free_show_signup');

        await sendEmailOrThrow({
          to: email,
          subject: `You're entered in the ${FREE_SHOW_PUBLIC_NAME}!`,
          replyTo: ADMIN_EMAIL_ADDRESS,
          html: confirmation.html,
          text: confirmation.text,
        }, 'customer free show confirmation');

      } else {
        // General contact: use same templates
        const subject = `New Contact from ${name || 'Unknown'}`;
        const services = toServiceCategories(rest.services);

        const emailData = {
          firstName: name?.split(' ')?.[0] || name || 'Friend',
          lastName: name?.split(' ')?.slice(1).join(' ') || '',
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

        const { html, text } = generateContactEmailTemplate(emailData);

        await sendEmailOrThrow({
          to: getAdminRecipients(),
          subject,
          html,
          text,
          replyTo: email,
        }, 'admin general contact notification');

        const confirmation = generateCustomerConfirmationTemplate(emailData, 'contact');

        await sendEmailOrThrow({
          to: email,
          subject: 'We got your message!',
          replyTo: ADMIN_EMAIL_ADDRESS,
          html: confirmation.html,
          text: confirmation.text,
        }, 'customer general confirmation');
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
