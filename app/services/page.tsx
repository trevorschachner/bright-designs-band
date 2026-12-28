import type { Metadata } from "next"
import Link from "next/link"
import { generateMetadata as buildMetadata } from "@/lib/seo/metadata"
import { servicesContent as copy } from "@/lib/content/services"
import { serviceGroups } from "@/lib/content/brand"
import { testimonials } from "@/lib/data/testimonials"
import { quoteSentences, splitHighlight } from "@/lib/services-display"
import PageHero from "@/components/layout/page-hero"
import { H3, LEAD, SectionHead, SectionRow, WRAP } from "@/components/layout/section-head"
import { Button } from "@/components/ui/button"
import { ProcessSheet } from "@/components/features/services/process-sheet"
import { FOCUS, ShowImage, showArt } from "@/components/features/services/shared"

export const metadata: Metadata = buildMetadata({
  title: "Marching Band Music, Drill, Visual Design and Judging | Bright Designs",
  description:
    "Custom music, catalog shows, drill, choreography, aesthetic design, program coordination and judging for high school marching bands.",
  path: "/services",
})

function Quote({ choice }: { choice: (typeof copy.testimonials.quotes)[number] }) {
  const t = testimonials.find((x) => x.author === choice.author)
  if (!t) return null
  const text = quoteSentences(t.content, choice.from ?? 0, choice.sentences)
  const parts = splitHighlight(text, choice.highlight)
  return (
    <figure>
      <blockquote className="font-heading text-[clamp(22px,2.1vw,28px)] font-semibold leading-[1.32] tracking-[-0.02em]">
        &ldquo;
        {parts ? (
          <>
            {parts.before}
            <mark className="bg-brand-lampshade text-inherit">{parts.mark}</mark>
            {parts.after}
          </>
        ) : (
          text
        )}
        &rdquo;
      </blockquote>
      <figcaption className="mt-5 text-[15px] text-brand-metal">
        <span className="block font-heading text-[17px] font-semibold text-brand-midnight">{t.author}</span>
        {t.title}, {t.school}
      </figcaption>
    </figure>
  )
}

export default function ServicesPage() {
  const { hero, music, visual, coordination, judging, limits, onTime, process, firstCall, inbox } = copy
  return (
    <div className="text-brand-midnight">
      <PageHero title={hero.headline} subtitle={hero.body}>
        <Button asChild>
          <Link href={hero.primary.href}>{hero.primary.label}</Link>
        </Button>
      </PageHero>
      <div className={WRAP}>
        <nav aria-label={copy.menuLabel} className="flex flex-wrap gap-x-7 gap-y-3 border-y py-5">
          {serviceGroups.map((group) => (
            <Link key={group.id} href={`#${group.id}`} className={`${FOCUS} font-medium underline underline-offset-4`}>
              {group.name}
            </Link>
          ))}
        </nav>
        <section id="music" aria-labelledby="music-h" className="scroll-mt-20 py-14 md:py-20">
          <SectionHead id="music-h" label={music.heading} heading={music.statement}>
            <p className={LEAD}>{music.intro}</p>
          </SectionHead>
          <div className="grid gap-10 lg:grid-cols-3 lg:gap-7">
            {music.paths.map((path) => (
              <article key={path.id} id={path.id} className="flex scroll-mt-24 flex-col">
                <ShowImage slug={path.show} sizes="(min-width: 1024px) 380px, 100vw" rounded="rounded-lg" />
                <h3 className={`${H3} mt-6`}>{path.name}</h3>
                <p className="mt-4 leading-relaxed">{path.summary}</p>
                <p className="mb-6 mt-3 leading-relaxed text-muted-foreground">{path.detail}</p>
                <div className="mt-auto flex flex-wrap items-center gap-4">
                  <Button variant="outline" asChild>
                    <Link href={path.cta.href}>{path.cta.label}</Link>
                  </Button>
                  <Link className={`${FOCUS} text-sm underline underline-offset-4`} href={showArt(path.show).href}>
                    {showArt(path.show).title}
                  </Link>
                </div>
              </article>
            ))}
          </div>
        </section>
      </div>
      <section id="visual" aria-labelledby="visual-h" className="scroll-mt-16 bg-muted/30 py-14 md:py-20">
        <div className={WRAP}>
          <SectionHead id="visual-h" label={visual.heading} heading={visual.statement}>
            <p className={LEAD}>{visual.intro}</p>
          </SectionHead>
          {visual.rows.map((row) => (
            <article
              id={row.id}
              key={row.id}
              className="grid scroll-mt-20 gap-3 border-t py-6 md:grid-cols-[1fr_2fr] md:gap-12"
            >
              <h3 className={H3}>{row.name}</h3>
              <p className="max-w-[65ch] leading-relaxed">
                {row.short} {row.how}
              </p>
            </article>
          ))}
        </div>
      </section>
      <div className={WRAP}>
        <div className="grid gap-12 py-16 md:grid-cols-2 md:py-24">
          {[coordination, judging].map((service) => (
            <section key={service.id} id={service.id} className="flex scroll-mt-24 flex-col items-start">
              <h2 className={H3}>{service.heading}</h2>
              <p className={`${LEAD} mb-6 mt-4 max-w-[50ch]`}>{service.intro}</p>
              <Button variant="outline" className="mt-auto" asChild>
                <Link href={service.cta.href}>{service.cta.label}</Link>
              </Button>
            </section>
          ))}
        </div>
        <section id={limits.id} aria-labelledby="limits-h" className="scroll-mt-24 pb-16 md:pb-24">
          <SectionHead id="limits-h" label={limits.heading} heading={limits.statement} />
          <dl>
            {limits.items.map((item) => (
              <div key={item.name} className="grid gap-3 border-t py-6 md:grid-cols-[1fr_2fr] md:gap-12">
                <dt className={H3}>{item.name}</dt>
                <dd className="max-w-[65ch] leading-relaxed">{item.why}</dd>
              </div>
            ))}
          </dl>
        </section>
        <section id={onTime.id} aria-labelledby="on-time-h" className="scroll-mt-24 pb-16 md:pb-24">
          <SectionHead id="on-time-h" label={onTime.heading} heading={onTime.statement}>
            <div className="space-y-4">
              {onTime.paragraphs.map((paragraph) => (
                <p key={paragraph} className={LEAD}>
                  {paragraph}
                </p>
              ))}
            </div>
          </SectionHead>
        </section>
        <section id="process" aria-labelledby="season-h" className="scroll-mt-24 pb-10">
          <SectionHead id="season-h" label={process.heading} heading={process.statement}>
            <p className={LEAD}>{process.intro}</p>
          </SectionHead>
          <ProcessSheet process={process} />
        </section>
        <div id="inbox" className="scroll-mt-24">
          <SectionRow id="inbox-h" heading={inbox.heading}>
            <p className={LEAD}>{inbox.intro}</p>
          </SectionRow>
        </div>
        <section id={firstCall.id} aria-labelledby="first-call-h" className="scroll-mt-24 border-t py-16 md:py-24">
          <SectionHead id="first-call-h" label={firstCall.heading} heading={firstCall.statement}>
            <div className="space-y-4">
              {firstCall.paragraphs.map((paragraph) => (
                <p key={paragraph} className={LEAD}>
                  {paragraph}
                </p>
              ))}
              <Button variant="outline" asChild>
                <Link href={firstCall.cta.href}>{firstCall.cta.label}</Link>
              </Button>
            </div>
          </SectionHead>
        </section>
        <section
          aria-label={copy.testimonials.label}
          className="grid gap-10 border-t py-16 md:grid-cols-2 md:gap-16 md:py-24"
        >
          {copy.testimonials.quotes.map((choice) => (
            <Quote key={choice.author} choice={choice} />
          ))}
        </section>
      </div>
    </div>
  )
}
