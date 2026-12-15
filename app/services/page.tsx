import type { Metadata } from 'next'
import Image from "next/image"
import Link from "next/link"

import { generateMetadata as buildMetadata } from '@/lib/seo/metadata'
import { serviceGroups } from "@/lib/content/brand"
import { servicesContent as copy, type ServiceRow, type SingleService, type Way } from "@/lib/content/services"
import { testimonials } from "@/lib/data/testimonials"
import { quoteSentences, splitHighlight } from "@/lib/services-display"
import PageHero from "@/components/layout/page-hero"
import { H3, LEAD } from "@/components/layout/section-head"
import { ProcessSheet } from "@/components/features/services/process-sheet"
import {
  Button,
  FOCUS,
  LINE,
  MUTED,
  ON_DARK_MUTED,
  ON_LAMPSHADE_MUTED,
  SectionHead,
  WRAP,
  showArt,
} from "@/components/features/services/shared"

export const metadata: Metadata = buildMetadata({
  title: "Marching Band Music, Drill, Visual Design and Judging | Bright Designs",
  description: "Custom music, build-your-own shows from our library, full show resale, custom drill, choreography, aesthetic design and competition judging for high school marching bands.",
  path: "/services",
})

// All copy lives in lib/content/services.ts.

const ART_LINK = `${FOCUS} font-medium text-brand-midnight underline underline-offset-[3px]`

/** One show's art, or slices of several, with the titles linked underneath. */
function ShowArt({ slugs, sizes }: { slugs: string[]; sizes: string }) {
  const shows = slugs.map(showArt)
  return (
    <figure>
      <div className="flex aspect-[16/9] gap-1 overflow-hidden rounded-2xl">
        {shows.map((show) => (
          <div key={show.slug} className="relative flex-1 bg-brand-midnight">
            <Image src={show.image} alt={show.alt} fill sizes={sizes} className="object-cover" />
          </div>
        ))}
      </div>
      <figcaption className={`mt-2.5 flex flex-wrap gap-x-4 gap-y-1 text-sm ${MUTED}`}>
        {shows.map((show) => (
          <Link key={show.slug} href={show.href} className={ART_LINK}>
            {show.title}
          </Link>
        ))}
      </figcaption>
    </figure>
  )
}

/** One of the three ways to get music. On wide screens the rows line up across all three. */
function WayColumn({ way }: { way: Way }) {
  return (
    <article
      id={way.id}
      className="flex scroll-mt-24 flex-col min-[1100px]:row-span-6 min-[1100px]:grid min-[1100px]:grid-rows-subgrid min-[1100px]:gap-y-0"
    >
      <ShowArt slugs={way.art} sizes="(min-width: 1100px) 380px, 100vw" />
      <div className="pb-6 pt-6">
        <h3 className={H3}>{way.name}</h3>
        <p className="mt-2.5 text-[17px] leading-[1.5]">{way.summary}</p>
      </div>
      {copy.music.questions.map((question, i) => (
        <div key={question} className={`border-t py-4 ${LINE}`}>
          <h4 className="font-heading text-[15px] font-semibold">{question}</h4>
          <p className={`mt-1 text-base leading-[1.5] ${MUTED}`}>{way.answers[i]}</p>
        </div>
      ))}
      <div className="pt-3">
        <Button cta={way.cta} tone="outline" />
      </div>
    </article>
  )
}

function VisualRow({ row }: { row: ServiceRow }) {
  return (
    <article
      id={row.id}
      className={`grid scroll-mt-24 grid-cols-1 items-center gap-x-12 gap-y-5 border-t py-8 md:grid-cols-[minmax(0,1fr)_280px] md:py-10 min-[1100px]:grid-cols-[minmax(0,4fr)_minmax(0,6fr)_300px] ${LINE}`}
    >
      <div>
        <h3 className={H3}>{row.name}</h3>
        <p className="mt-2 text-[17px]">{row.short}</p>
      </div>
      <p className={`max-w-[52ch] text-[17px] leading-[1.6] md:col-start-1 min-[1100px]:col-start-auto ${MUTED}`}>{row.how}</p>
      <div className="max-w-[320px] md:col-start-2 md:row-span-2 md:row-start-1 min-[1100px]:col-start-3 min-[1100px]:row-span-1">
        <ShowArt slugs={[row.show]} sizes="300px" />
      </div>
    </article>
  )
}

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
            <mark
              className="bg-transparent px-0.5 text-inherit"
              style={{ backgroundImage: "linear-gradient(transparent 60%, #FFD230 60%)" }}
            >
              {parts.mark}
            </mark>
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

function SinglePanel({ svc, dark = false }: { svc: SingleService; dark?: boolean }) {
  const h = `${svc.id}-h`
  return (
    <section
      id={svc.id}
      aria-labelledby={h}
      className={`flex scroll-mt-24 flex-col items-start rounded-[20px] p-7 md:rounded-3xl md:p-12 ${dark ? "bg-brand-midnight text-white" : "bg-brand-lampshade"}`}
    >
      <h2 id={h} className="font-heading text-[clamp(30px,3.2vw,44px)] font-bold leading-[1.08] tracking-[-0.03em]">
        {svc.heading}
      </h2>
      <p className={`mb-8 mt-4 max-w-[46ch] text-[17px] leading-[1.6] ${dark ? ON_DARK_MUTED : ON_LAMPSHADE_MUTED}`}>{svc.intro}</p>
      <div className="mt-auto w-full">
        <Button cta={svc.cta} tone={dark ? "outline-dark" : "outline"} />
      </div>
    </section>
  )
}

/** Every service by name, in its group, each linking to its section below. */
function ServiceMenu() {
  return (
    <nav aria-label={copy.menuLabel} className="pb-4">
      <div className={WRAP}>
        <ul className="grid grid-cols-2 gap-x-8 gap-y-8 border-t-2 border-brand-midnight pt-6 min-[1100px]:grid-cols-4">
          {serviceGroups.map((group) => (
            <li key={group.id}>
              <Link href={`#${group.id}`} className={`${FOCUS} font-heading text-lg font-bold underline-offset-4 hover:underline`}>
                {group.name}
              </Link>
              {group.services.length > 1 && (
                <ul className="mt-1.5">
                  {group.services.map((service) => (
                    <li key={service.id}>
                      <Link href={`#${service.id}`} className={`${FOCUS} inline-block py-1 text-base underline-offset-4 hover:underline ${MUTED}`}>
                        {service.name}
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </li>
          ))}
        </ul>
      </div>
    </nav>
  )
}

export default function ServicesPage() {
  const { hero, music, visual, coordination, judging, process, files } = copy

  return (
    <div className="bg-white pb-2 text-brand-midnight selection:bg-brand-electric selection:text-brand-midnight">
      <PageHero wide title={hero.headline} subtitle={hero.body}>
        <Button cta={hero.primary} tone="primary" />
        <Button cta={hero.secondary} tone="outline" />
      </PageHero>
      <ServiceMenu />

      {/* Music */}
      <section id="music" aria-labelledby="music-h" className="scroll-mt-20 py-16 md:py-24">
        <div className={WRAP}>
          <SectionHead id="music-h" heading={music.heading}>
            <p className={LEAD}>{music.intro}</p>
          </SectionHead>
          <div className="grid grid-cols-1 gap-x-10 gap-y-16 min-[1100px]:grid-cols-3 min-[1100px]:gap-y-0">
            {music.paths.map((way) => (
              <WayColumn key={way.id} way={way} />
            ))}
          </div>
        </div>
      </section>

      {/* Visual design */}
      <section id="visual" aria-labelledby="visual-h" className="scroll-mt-20 bg-muted/30 py-16 md:py-24">
        <div className={WRAP}>
          <SectionHead id="visual-h" heading={visual.heading}>
            <p className={LEAD}>{visual.intro}</p>
          </SectionHead>
          {visual.rows.map((row) => (
            <VisualRow key={row.id} row={row} />
          ))}
        </div>
      </section>

      {/* Program coordination and judging */}
      <div className="mx-2 my-4 grid grid-cols-1 gap-4 md:mx-4 min-[1100px]:grid-cols-[7fr_5fr]">
        <SinglePanel svc={coordination} />
        <SinglePanel svc={judging} dark />
      </div>

      {/* Process, and the files it ends with */}
      <section id="process" aria-labelledby="proc-h" className="scroll-mt-20 py-16 md:py-24">
        <div className={WRAP}>
          <SectionHead id="proc-h" heading={process.heading}>
            <p className={LEAD}>{process.intro}</p>
          </SectionHead>
          <ProcessSheet process={process} />

          <div id="files" className="mt-14 scroll-mt-24 md:mt-20">
            <h3 className={H3}>{files.heading}</h3>
            <p className={`mt-2 text-[17px] ${MUTED}`}>{files.intro}</p>
            <dl className="mt-6 grid grid-cols-1 gap-x-10 sm:grid-cols-2 min-[1100px]:grid-cols-4">
              {files.items.map((item) => (
                <div key={item.label} className={`border-t py-4 ${LINE}`}>
                  <dt className="font-heading text-[17px] font-semibold">{item.label}</dt>
                  <dd className={`mt-1 text-base ${MUTED}`}>{item.detail}</dd>
                </div>
              ))}
            </dl>
          </div>
        </div>
      </section>

      {/* Testimonials */}
      <section aria-label={copy.testimonials.label} className="pb-16 md:pb-24">
        <div className={WRAP}>
          <div className={`grid grid-cols-1 gap-12 border-t pt-12 md:pt-16 min-[1100px]:grid-cols-2 min-[1100px]:gap-x-[72px] ${LINE}`}>
            {copy.testimonials.quotes.map((choice) => (
              <Quote key={choice.author} choice={choice} />
            ))}
          </div>
        </div>
      </section>
    </div>
  )
}
