import type { Metadata } from 'next'
import { generateMetadata as buildMetadata } from '@/lib/seo/metadata'
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@/components/ui/accordion'
import Link from 'next/link'
import { JsonLd } from '@/components/features/seo/JsonLd'
import { createFAQSchema } from '@/lib/seo/structured-data'
import { FAQ_PAGE as copy, FAQ_SECTIONS, FAQS } from '@/lib/content/faqs'
import PageHero from '@/components/layout/page-hero'
import { SectionRow, WRAP } from '@/components/layout/section-head'

export const metadata: Metadata = buildMetadata({ title: "Marching Band Design FAQs - Common Questions Answered | Bright Designs", description: "Answers to the most common questions about custom marching band show design, arrangements, timelines, pricing, and working with Bright Designs.", path: '/faqs' })

// Copy lives in lib/content/faqs.ts.
// Built from the same array the page renders, so the schema never drifts from the copy.
const faqSchema = createFAQSchema(FAQS)

const sectionId = (category: string) => `faq-${category.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`

export default function FaqsPage() {
  return (
    <div className="bg-white text-brand-midnight">
      <JsonLd data={faqSchema} />
      <PageHero
        title={copy.headline}
        subtitle={
          <>
            {copy.body}{' '}
            <Link
              href={copy.ask.href}
              className="rounded-sm font-medium text-brand-midnight underline underline-offset-[3px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              {copy.ask.label}
            </Link>
          </>
        }
      />

      <div className={`${WRAP} pb-[88px] md:pb-[120px]`}>
        {FAQ_SECTIONS.map((section) => {
          const id = sectionId(section.category)
          return (
            <SectionRow key={section.category} id={id} heading={section.category}>
              <Accordion type="multiple" className="divide-y divide-border">
                {section.items.map((item, i) => (
                  <AccordionItem key={i} value={`${section.category}-${i}`} className="border-none">
                    <AccordionTrigger className="gap-4 py-4 text-left font-heading text-[17px] font-semibold hover:no-underline">
                      {item.question}
                    </AccordionTrigger>
                    <AccordionContent className="max-w-[68ch] pb-5 text-base leading-relaxed text-muted-foreground">
                      {item.answer}
                    </AccordionContent>
                  </AccordionItem>
                ))}
              </Accordion>
            </SectionRow>
          )
        })}
      </div>
    </div>
  )
}
