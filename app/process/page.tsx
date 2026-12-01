import type { Metadata } from 'next'
import Link from 'next/link'
import { generateMetadata as buildMetadata } from '@/lib/seo/metadata'

export const metadata: Metadata = buildMetadata({ title: "Our Design Process - How We Build Your Marching Band Show | Bright Designs", description: "How a custom Bright Designs show comes together, from the first conversation to support during your season.", path: '/process' })

// The real order of a custom show, written once for every screen size.
const STEPS: { title: string; body: string }[] = [
  {
    title: 'You get in touch',
    body: 'Send the inquiry form or email us. Trevor or Brighton replies by email.',
  },
  {
    title: 'We talk about your students',
    body: 'On a call and through a few short intake forms, we learn your band size, instrumentation, what your students play well, your circuit, your timeline, and any theme ideas you already have.',
  },
  {
    title: 'Contract',
    body: 'We put the services, what we deliver, and the delivery dates in writing before any work starts. Music and drill are separate services, so you only sign up for what you need.',
  },
  {
    title: 'Concepts',
    body: 'We bring show ideas built around your students: parts that show off what they do well and give them something to grow into.',
  },
  {
    title: 'Drafts',
    body: 'We send drafts on the dates we agreed, you and your staff give feedback, and we revise.',
  },
  {
    title: 'Final materials',
    body: 'You get the finished materials for what you ordered, such as scores, parts, and audio, so rehearsals can start.',
  },
  {
    title: 'Through the season',
    body: 'If something isn’t working on the field, tell us and we’ll adjust it with you.',
  },
]

export default function ProcessPage() {
  return (
    <div className="min-h-screen bg-background">
      <section className="plus-section bg-background">
        <div className="plus-container">
          <div className="mx-auto max-w-2xl">
            <h1 className="plus-h2 mb-4">How a show comes together</h1>
            <p className="plus-body-lg mb-12">
              This is the order we work in for a custom show, from your first message to the end of your season.
            </p>

            <ol className="space-y-8">
              {STEPS.map((step, i) => (
                <li key={step.title} className="grid grid-cols-[2rem_1fr] gap-4">
                  <span
                    aria-hidden="true"
                    className="flex h-8 w-8 items-center justify-center rounded-full bg-primary text-sm font-semibold text-primary-foreground tabular-nums"
                  >
                    {i + 1}
                  </span>
                  <div>
                    <h2 className="text-xl font-heading font-semibold text-foreground mb-1">{step.title}</h2>
                    <p className="text-base leading-relaxed text-muted-foreground">{step.body}</p>
                  </div>
                </li>
              ))}
            </ol>

            <p className="mt-12 text-base text-muted-foreground">
              Questions about any step?{' '}
              <Link href="/faqs" className="text-foreground underline underline-offset-4">
                Read the FAQs
              </Link>{' '}
              or{' '}
              <Link href="/contact" className="text-foreground underline underline-offset-4">
                contact us
              </Link>
              .
            </p>
          </div>
        </div>
      </section>
    </div>
  )
}
