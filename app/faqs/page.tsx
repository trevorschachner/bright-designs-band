import type { Metadata } from 'next'
import { Card } from '@/components/ui/card'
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
import { FAQ_SECTIONS, FAQS } from '@/lib/content/faqs'

export const metadata: Metadata = buildMetadata({ title: "Marching Band Design FAQs - Common Questions Answered | Bright Designs", description: "Answers to the most common questions about custom marching band show design, arrangements, timelines, pricing, and working with Bright Designs.", path: '/faqs' })

// Built from the same array the page renders, so the schema never drifts from the copy.
const faqSchema = createFAQSchema(FAQS)

export default function FaqsPage() {
  return (
    <div className="min-h-screen bg-background">
      <JsonLd data={faqSchema} />
      <div className="container mx-auto py-20 max-w-3xl px-4">
        <h1 className="text-4xl font-heading font-bold text-center mb-4 text-foreground">
          Frequently asked questions
        </h1>
        <p className="text-lg text-center mb-12 text-muted-foreground">
          Common questions from directors. Don&apos;t see yours?{' '}
          <Link href="/contact" className="text-foreground underline underline-offset-4 hover:text-brand-midnight">
            Ask us directly.
          </Link>
        </p>

        <div className="space-y-10">
          {FAQ_SECTIONS.map((section) => (
            <div key={section.category}>
              <h2 className="text-lg font-heading font-semibold text-foreground mb-3 px-1">
                {section.category}
              </h2>
              <Card className="overflow-hidden p-6">
              <Accordion type="multiple" className="divide-y divide-border">
                {section.items.map((item, i) => (
                  <AccordionItem key={i} value={`${section.category}-${i}`} className="border-none px-5">
                    <AccordionTrigger className="text-left font-medium text-base py-4 hover:no-underline">
                      {item.question}
                    </AccordionTrigger>
                    <AccordionContent className="text-muted-foreground leading-relaxed pb-4">
                      {item.answer}
                    </AccordionContent>
                  </AccordionItem>
                ))}
              </Accordion>
              </Card>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
