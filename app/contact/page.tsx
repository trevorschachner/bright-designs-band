"use client"

import React, { Suspense, useState } from 'react'
import Link from 'next/link'
import { useSearchParams } from 'next/navigation'
import { InquiryForm, VERIFICATION_HELP } from '@/components/forms/inquiry-form'
import { LEGAL_CONTACT_EMAIL as CONTACT_EMAIL } from '@/lib/content/legal'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { CheckCircle, Mail } from 'lucide-react'
import { CONTACT_INTEREST_PARAM, readContactInterest } from '@/lib/contact-link'
import { postContact } from '@/lib/page-trail'

interface ContactPayload {
  type: 'inquiry' | 'contact';
  name: string;
  email: string;
  message?: string;
  [key: string]: unknown;
}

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
        setSubmitError(
          body?.error === 'Verification failed'
            ? VERIFICATION_HELP
            : `Your inquiry didn't send. Try again in a minute, or email us at ${CONTACT_EMAIL}.`
        );
        return;
      }

      setSubmitted(true);
      // Scroll to top to reveal confirmation
      if (typeof window !== 'undefined') {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
    } catch {
      setSubmitError(`Your inquiry didn't send. Check your connection and try again, or email us at ${CONTACT_EMAIL}.`);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="container mx-auto px-4 py-12 sm:py-16 md:py-20">
      <div className="max-w-3xl mx-auto">
        <div className="text-center mb-10">
          <h1 className="text-4xl font-heading font-bold tracking-tight text-foreground sm:text-5xl">
            Contact us
          </h1>
          <p className="mt-4 text-lg leading-8 text-muted-foreground">
            Tell us about your band. Trevor or Brighton reads every inquiry and replies by email.
          </p>
        </div>
        <Card className="p-6 sm:p-8">
          {submitted ? (
            <div role="status">
              <div className="flex items-center gap-3 mb-4">
                <CheckCircle className="w-7 h-7 shrink-0 text-brand-turf" aria-hidden="true" />
                <h2 className="text-2xl font-heading font-semibold">Got it. Your inquiry is in.</h2>
              </div>
              <p className="text-foreground/90 leading-relaxed">
                Trevor or Brighton will reply from {CONTACT_EMAIL} within 24 hours. If you don&apos;t
                see it, check your spam folder, or write to us directly.
              </p>
              <div className="flex flex-col sm:flex-row gap-3 mt-8">
                <Button asChild>
                  <a href={`mailto:${CONTACT_EMAIL}`}>
                    <Mail className="w-4 h-4 mr-2" aria-hidden="true" /> Email {CONTACT_EMAIL}
                  </a>
                </Button>
                <Button variant="outline" asChild>
                  <Link href="/shows">Browse shows</Link>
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
    </div>
  );
}
