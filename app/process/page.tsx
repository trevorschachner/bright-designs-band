import type { Metadata } from 'next'
import Link from 'next/link'

import { generateMetadata as buildMetadata } from '@/lib/seo/metadata'
import { processContent as copy } from '@/lib/content/process'
import PageHero from '@/components/layout/page-hero'
import { H3, WRAP } from '@/components/layout/section-head'
import { FOCUS, Rich } from '@/components/features/services/shared'

export const metadata: Metadata = buildMetadata({ title: "Our Design Process - How We Build Your Marching Band Show | Bright Designs", description: "How a custom Bright Designs show comes together, from the first call to adjustments during your season.", path: '/process' })

// Copy lives in lib/content/process.ts. The six steps are the ones on /services.

export default function ProcessPage() {
  return (
    <div className="bg-white text-brand-midnight">
      <PageHero title={copy.hero.headline} subtitle={copy.hero.body} />

      <section aria-label={copy.stepsLabel} className="pb-[88px] md:pb-[120px]">
        <div className={WRAP}>
          <ol>
            {copy.steps.map((step, i) => (
              <li
                key={step.name}
                className="grid grid-cols-1 gap-x-12 gap-y-4 border-t border-border py-8 md:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] md:py-10 min-[1100px]:grid-cols-[minmax(0,3fr)_minmax(0,5fr)_minmax(0,3fr)]"
              >
                <div className="md:row-span-2 min-[1100px]:row-span-1">
                  <span aria-hidden="true" className="block font-heading text-sm font-semibold tabular-nums">
                    {String(i + 1).padStart(2, '0')}
                  </span>
                  <h2 className={`${H3} mt-2`}>{step.name}</h2>
                </div>
                <div className="max-w-[60ch] space-y-3 text-[17px] leading-[1.6]">
                  {step.detail.map((paragraph) => (
                    <p key={paragraph}>{paragraph}</p>
                  ))}
                </div>
                <div className="text-base text-muted-foreground md:col-start-2 min-[1100px]:col-start-auto">
                  <span className="mb-1 block font-heading text-sm font-semibold text-brand-midnight">{copy.getLabel}</span>
                  <Rich text={step.get} linkClassName="font-medium text-brand-midnight underline underline-offset-[3px]" />
                </div>
              </li>
            ))}
          </ol>

          <p className="flex flex-wrap justify-between gap-x-6 gap-y-3 border-t-2 border-brand-midnight pt-5 text-base">
            <span>{copy.footer.label}</span>
            <span>
              {copy.footer.links.map((link, i) => (
                <span key={link.href}>
                  {i > 0 && <span aria-hidden="true"> · </span>}
                  <Link href={link.href} className={`${FOCUS} font-medium underline underline-offset-[3px]`}>
                    {link.label}
                  </Link>
                </span>
              ))}
            </span>
          </p>
        </div>
      </section>
    </div>
  )
}
