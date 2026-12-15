"use client"

import React, { Suspense, useState } from 'react'
import Link from 'next/link'
import { useSearchParams } from 'next/navigation'
import { InquiryForm, VERIFICATION_HELP } from '@/components/forms/inquiry-form'
import { LEGAL_CONTACT_EMAIL as CONTACT_EMAIL } from '@/lib/content/legal'
import { contactContent as copy } from '@/lib/content/contact'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { CheckCircle, Mail } from 'lucide-react'
import { CONTACT_INTEREST_PARAM, readContactInterest } from '@/lib/contact-link'
import { postContact } from '@/lib/page-trail'
import { H1_DISPLAY, HERO_GRID_CLASS, HERO_GRID_STYLE, HERO_LEAD } from '@/components/layout/page-hero'
import { WRAP } from '@/components/layout/section-head'

// Copy lives in lib/content/contact.ts.

interface ContactPayload {
  type: 'inquiry' | 'contact';
  name: string;
  email: string;
  message?: string;
  [key: string]: unknown;
}

const withEmail = (text: string) => text.replace('{email}', CONTACT_EMAIL)

// Show and arrangement pages link here with ?interest=<title> so the inquiry
// topic arrives prefilled. useSearchParams needs a Suspense boundary for the
// static build; the fallback renders the same page without the prefill.
export default function ContactPage() {
  return (
    <Suspense fallback={<ContactPageContent interest="" />}>
      <ContactPageWithParams />
    </Suspense>
  );
}

function ContactPageWithParams() {
  const searchParams = useSearchParams();
  const interest = readContactInterest(searchParams.get(CONTACT_INTEREST_PARAM));
  return <ContactPageContent interest={interest} />;
}

function ContactPageContent({ interest }: { interest: string }) {
  const [isLoading, setIsLoading] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const handleSubmit = async (data: ContactPayload) => {
    setIsLoading(true);
    setSubmitError(null);
    try {
      const response = await postContact({ ...data, type: 'inquiry', source: 'contact' });

      if (!response.ok) {
        const body = await response.json().catch(() => null);
        setSubmitError(body?.error === 'Verification failed' ? VERIFICATION_HELP : withEmail(copy.errors.send));
        return;
      }

      setSubmitted(true);
      // Scroll to top to reveal confirmation
      if (typeof window !== 'undefined') {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
    } catch {
      setSubmitError(withEmail(copy.errors.network));
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <section
      className={`bg-white pb-16 pt-[72px] text-brand-midnight md:pb-24 md:pt-28 ${HERO_GRID_CLASS}`}
      style={HERO_GRID_STYLE}
    >
      <div
        className={`${WRAP} grid grid-cols-1 items-start gap-10 min-[1100px]:grid-cols-[minmax(0,1fr)_minmax(0,600px)] min-[1100px]:gap-16`}
      >
        <div className="min-[1100px]:sticky min-[1100px]:top-28">
          <h1 className={H1_DISPLAY}>{copy.hero.headline}</h1>
          <p className={`mt-8 max-w-[40ch] md:mt-10 ${HERO_LEAD}`}>{copy.hero.body}</p>
          <p className="mt-4 text-base text-muted-foreground">
            {copy.direct.label}{' '}
            <a
              href={`mailto:${CONTACT_EMAIL}`}
              className="rounded-sm font-medium text-brand-midnight underline underline-offset-[3px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              {CONTACT_EMAIL}
            </a>
            {copy.direct.after}
          </p>
          <div className="mt-8 hidden max-w-[40ch] border-t border-border pt-6 min-[1100px]:block">
            <h2 className="font-heading text-lg font-semibold">{copy.helps.heading}</h2>
            <ul className="mt-3 list-disc space-y-2 pl-5 text-base text-muted-foreground">
              {copy.helps.items.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </div>
        </div>
        <Card className="w-full max-w-3xl p-6 text-foreground sm:p-8">
          {submitted ? (
            <div role="status">
              <div className="flex items-center gap-3 mb-4">
                <CheckCircle className="w-7 h-7 shrink-0 text-brand-turf" aria-hidden="true" />
                <h2 className="text-2xl font-heading font-semibold">{copy.sent.heading}</h2>
              </div>
              <p className="text-foreground/90 leading-relaxed">{withEmail(copy.sent.body)}</p>
              <div className="flex flex-col sm:flex-row gap-3 mt-8">
                <Button asChild>
                  <a href={`mailto:${CONTACT_EMAIL}`}>
                    <Mail className="w-4 h-4 mr-2" aria-hidden="true" /> {withEmail(copy.sent.emailButton)}
                  </a>
                </Button>
                <Button variant="outline" asChild>
                  <Link href={copy.sent.browse.href}>{copy.sent.browse.label}</Link>
                </Button>
              </div>
            </div>
          ) : (
            <InquiryForm
              key={interest}
              showTitle={interest || undefined}
              onSubmit={handleSubmit as any}
              isLoading={isLoading}
              isGeneralInquiry={true}
              submitError={submitError}
            />
          )}
        </Card>
      </div>
    </section>
  );
}
