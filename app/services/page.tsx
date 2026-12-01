import type { Metadata } from 'next'
import Image from "next/image"
import Link from "next/link"

import { generateMetadata as buildMetadata } from '@/lib/seo/metadata'
import { servicesContent as copy, type ServiceRow, type SingleService } from "@/lib/content/services"
import { testimonials } from "@/lib/data/testimonials"
import { quoteSentences, splitHighlight } from "@/lib/services-display"
import { DrillTile } from "@/components/features/services/drill-diagram"
import { InboxPacket } from "@/components/features/services/inbox-packet"
import { PosterWall } from "@/components/features/services/poster-wall"
import { ProcessSheet } from "@/components/features/services/process-sheet"
import { SeasonTimeline } from "@/components/features/services/season-timeline"
import { WayPath } from "@/components/features/services/way-path"
import {
  Button,
  FOCUS,
  FOCUS_DARK,
  H2,
  LINE,
  MUTED,
  ON_DARK_MUTED,
  PANEL,
  Rich,
  SectionHead,
  SKY_DISPLAY,
  SKY_INK,
  WRAP,
  showArt,
} from "@/components/features/services/shared"

export const metadata: Metadata = buildMetadata({
  title: "Marching Band Music, Drill, Visual Design and Judging | Bright Designs",
  description: "Custom music, build-your-own shows from our library, full show resale, custom drill, choreography, aesthetic design and competition judging for high school marching bands.",
  path: "/services",
})

// All copy lives in lib/content/services.ts.

const GRID_LINES = {
  backgroundImage: "linear-gradient(#EEF0F5 1px, transparent 1px), linear-gradient(90deg, #EEF0F5 1px, transparent 1px)",
}

/** "What you get" / "How we work" labels: visible when the row stacks, screen-reader only in the wide table. */
function RowLabel({ children }: { children: string }) {
  return <span className={`mb-1.5 block font-heading text-sm font-medium min-[1100px]:sr-only ${MUTED}`}>{children}</span>
}

function ServiceTile({ row }: { row: ServiceRow }) {
  const tile = row.tile
  if (tile.kind === "drill") return <DrillTile diagram={tile.diagram} caption={tile.caption} />
  const art = showArt(tile.show)
  return (
    <figure className="overflow-hidden rounded-2xl bg-brand-midnight">
      <div className="relative aspect-[16/9]">
        <Image src={art.image} alt={art.alt} fill sizes="320px" className="object-cover" />
      </div>
      <figcaption className="px-3 pb-2.5 pt-2 text-[13px]">
        <Link href={art.href} className={`${FOCUS_DARK} text-white underline underline-offset-[3px]`}>
          {art.title}
        </Link>
      </figcaption>
    </figure>
  )
}

function ServiceRowItem({ row }: { row: ServiceRow }) {
  const cols = copy.visual.columns
  return (
    <article
      id={row.id}
      className={`grid scroll-mt-24 grid-cols-1 items-start gap-4 border-t py-8 md:grid-cols-[minmax(0,1fr)_240px] md:gap-x-8 md:py-9 min-[1100px]:grid-cols-[minmax(0,3fr)_minmax(0,3fr)_minmax(0,4fr)_240px] ${LINE}`}
    >
      <div className="md:col-start-1">
        <h3 className="font-heading text-[clamp(24px,2.4vw,32px)] font-bold leading-[1.08] tracking-[-0.03em]">{row.name}</h3>
        <p className={`mt-2 font-heading text-[15px] font-medium ${SKY_INK}`}>{row.when}</p>
      </div>
      <div className="md:col-start-1 min-[1100px]:col-start-auto">
        <RowLabel>{cols.writes}</RowLabel>
        <ul className="flex flex-wrap gap-2">
          {row.writes.map((item) => (
            <li key={item} className="rounded-full bg-[#F3F4F8] px-3.5 py-1.5 font-heading text-sm font-medium">
              {item}
            </li>
          ))}
        </ul>
      </div>
      <div className="text-base md:col-start-1 min-[1100px]:col-start-auto">
        <RowLabel>{cols.how}</RowLabel>
        <Rich text={row.how} />
      </div>
      <div className="mt-2 max-w-[320px] md:col-start-2 md:row-span-3 md:row-start-1 md:mt-0 md:max-w-none min-[1100px]:col-start-4 min-[1100px]:row-span-1">
        <ServiceTile row={row} />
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

/** A service that stands as its own group: heading, intro, optional list, CTA and a drill tile. */
function SinglePanel({ svc, light = false }: { svc: SingleService; light?: boolean }) {
  const h = `${svc.id}-h`
  return (
    <section
      id={svc.id}
      aria-labelledby={h}
      className={`${light ? "mx-2 rounded-[20px] bg-brand-lampshade text-brand-midnight md:mx-4 md:rounded-3xl" : PANEL} mb-4 scroll-mt-24 md:mb-6`}
    >
      <div className={`${WRAP} grid grid-cols-1 items-center gap-10 py-16 md:py-[88px] min-[1100px]:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] min-[1100px]:gap-[72px]`}>
        <div>
          <h2 id={h} className={`${H2} max-w-[14ch]`}>
            {svc.heading}
          </h2>
          <p className={`mt-5 max-w-[46ch] text-[17px] md:text-lg ${light ? MUTED : ON_DARK_MUTED}`}>{svc.intro}</p>
          {svc.items && (
            <ul className="mt-7 max-w-[46ch]">
              {svc.items.map((item) => (
                <li key={item} className={`border-t py-3 font-heading text-[17px] font-semibold ${light ? "border-brand-midnight/15" : "border-white/[.18]"}`}>
                  {item}
                </li>
              ))}
            </ul>
          )}
          <div className="mt-8">
            <Button cta={svc.cta} tone="primary" onDark={!light} />
          </div>
        </div>
        <div className="max-w-[400px] min-[1100px]:justify-self-end">
          <DrillTile diagram={svc.diagram} caption={svc.tileCaption} className={light ? "bg-brand-midnight" : "bg-[#243163]"} />
        </div>
      </div>
    </section>
  )
}

/** Every service on one screen, grouped, each linking to its section below. */
function ServiceMenu() {
  const { music, visual, coordination, judging, menuLabel } = copy
  // A one-service group: its heading is the service name, so the row under it shows only the description.
  const single = (svc: SingleService) => ({ id: svc.id, heading: svc.heading, items: [{ id: svc.id, name: "", short: svc.short }] })
  const groups = [
    { id: "music", heading: music.heading, items: music.paths },
    { id: "visual", heading: visual.heading, items: visual.rows },
    single(coordination),
    single(judging),
  ]
  let n = 0
  return (
    <nav aria-label={menuLabel} className="mt-16 border-t border-brand-midnight/15 pt-8 md:mt-20">
      <p className={`font-heading text-sm font-medium ${MUTED}`}>{menuLabel}</p>
      <div className="mt-6 grid grid-cols-1 gap-10 md:grid-cols-2 md:gap-x-8 min-[1100px]:grid-cols-[minmax(0,3fr)_minmax(0,3fr)_minmax(0,2.7fr)_minmax(0,2fr)]">
        {groups.map((group) => (
          <div key={group.id}>
            <h2 className="font-heading text-[22px] font-bold tracking-[-0.02em]">
              <Link href={`#${group.id}`} className={`${FOCUS} hover:underline hover:underline-offset-4`}>
                {group.heading}
              </Link>
            </h2>
            <ol className="mt-3">
              {group.items.map((item) => {
                n += 1
                return (
                  <li key={item.id} className={`border-t ${LINE}`}>
                    <Link
                      href={`#${item.id}`}
                      className={`${FOCUS} group grid grid-cols-[2.25rem_minmax(0,1fr)] gap-x-2 py-3.5`}
                    >
                      <span aria-hidden="true" className={`pt-px font-heading text-sm font-semibold tabular-nums ${SKY_INK}`}>
                        {String(n).padStart(2, "0")}
                      </span>
                      <span>
                        {item.name && (
                          <span className="block font-heading text-[17px] font-semibold leading-[1.3] group-hover:underline group-hover:underline-offset-4">
                            {item.name}
                          </span>
                        )}
                        <span className={`${item.name ? "mt-0.5" : ""} block text-[15px] leading-[1.45] ${MUTED}`}>{item.short}</span>
                      </span>
                    </Link>
                  </li>
                )
              })}
            </ol>
          </div>
        ))}
      </div>
    </nav>
  )
}

export default function ServicesPage() {
  const { hero, music, visual, coordination, judging, process, season, inbox, posterWall, contact } = copy

  return (
    <div className="overflow-x-clip bg-white pb-2 text-brand-midnight selection:bg-brand-electric selection:text-brand-midnight">
      {/* Hero */}
      <section
        className="bg-white pb-16 pt-[72px] [background-size:36px_36px] md:pb-24 md:pt-28 md:[background-size:48px_48px]"
        style={GRID_LINES}
      >
        <div className={WRAP}>
          <h1 className="max-w-[15ch] font-heading text-[clamp(44px,7.2vw,96px)] font-bold leading-[1.02] tracking-[-0.04em] [text-wrap:balance]">
            <Rich text={hero.headline} emClassName={SKY_DISPLAY} />
          </h1>
          <div className="mt-10 grid grid-cols-1 items-end gap-7 md:grid-cols-[minmax(0,1fr)_auto] md:gap-12">
            <p className={`max-w-[56ch] text-lg md:text-[21px] ${MUTED}`}>{hero.body}</p>
            <div className="flex flex-wrap gap-3">
              <Button cta={hero.primary} tone="primary" />
              <Button cta={hero.secondary} tone="outline" />
            </div>
          </div>
          <ServiceMenu />
        </div>
      </section>

      {/* Music */}
      <section id="music" aria-labelledby="music-h" className="scroll-mt-24 pb-10 pt-[88px] md:pb-[72px] md:pt-32">
        <div className={WRAP}>
          <SectionHead id="music-h" heading={music.heading}>
            <p className={`text-[17px] md:text-lg ${MUTED}`}>{music.intro}</p>
            <div aria-hidden="true" className={`mt-4 flex flex-wrap gap-x-7 gap-y-2 text-[15px] ${MUTED}`}>
              <span className="inline-flex items-center gap-2">
                <i className="inline-block h-3 w-3 rounded-full bg-brand-midnight" />
                {music.legend.newMusic}
              </span>
              <span className="inline-flex items-center gap-2">
                <i className="inline-block h-3 w-3 rounded-full border-2 border-brand-midnight" />
                {music.legend.existing}
              </span>
            </div>
          </SectionHead>
          {music.paths.map((way) => (
            <WayPath key={way.id} way={way} />
          ))}
        </div>
      </section>

      {/* Visual design */}
      <section id="visual" aria-labelledby="visual-h" className="scroll-mt-24 pb-8 pt-[88px] md:pb-16 md:pt-32">
        <div className={WRAP}>
          <SectionHead id="visual-h" heading={visual.heading}>
            <p className={`text-[17px] md:text-lg ${MUTED}`}>{visual.intro}</p>
          </SectionHead>
          <div
            aria-hidden="true"
            className={`hidden gap-8 pb-3 font-heading text-sm font-medium min-[1100px]:grid min-[1100px]:grid-cols-[minmax(0,3fr)_minmax(0,3fr)_minmax(0,4fr)_240px] ${MUTED}`}
          >
            <span>{visual.columns.service}</span>
            <span>{visual.columns.writes}</span>
            <span>{visual.columns.how}</span>
          </div>
          {visual.rows.map((row) => (
            <ServiceRowItem key={row.id} row={row} />
          ))}
        </div>
      </section>

      {/* Program coordination */}
      <SinglePanel svc={coordination} light />

      {/* Judging */}
      <SinglePanel svc={judging} />

      {/* Process */}
      <section id="process" aria-labelledby="proc-h" className="scroll-mt-24 py-[88px] md:pb-[120px] md:pt-32">
        <div className={WRAP}>
          <SectionHead id="proc-h" heading={process.heading}>
            <p className={`text-[17px] md:text-lg ${MUTED}`}>{process.intro}</p>
          </SectionHead>
          <ProcessSheet process={process} />
        </div>
      </section>

      {/* Season timeline */}
      <section aria-labelledby="season-h" className={PANEL}>
        <div className={`${WRAP} py-12 md:py-16`}>
          <SectionHead id="season-h" heading={season.heading}>
            <p className={`text-[17px] md:text-lg ${ON_DARK_MUTED}`}>
              <Rich text={season.intro} dark linkClassName="font-medium text-white underline underline-offset-[3px]" />
            </p>
          </SectionHead>
          <SeasonTimeline season={season} />
        </div>
      </section>

      {/* Show files */}
      <section
        id="inbox"
        aria-labelledby="inbox-h"
        className="mx-2 mt-12 scroll-mt-24 rounded-[20px] bg-brand-lampshade py-[72px] md:mx-4 md:mt-16 md:rounded-3xl md:py-[120px]"
      >
        <div className={`${WRAP} grid grid-cols-1 items-center gap-12 min-[1100px]:grid-cols-[minmax(0,6fr)_minmax(0,5fr)] min-[1100px]:gap-[72px]`}>
          <div>
            <h2 id="inbox-h" className={`${H2} max-w-[12ch]`}>
              {inbox.heading}
            </h2>
            <p className={`mt-5 max-w-[48ch] text-[17px] md:text-[19px] ${MUTED}`}>{inbox.intro}</p>
            <dl className="mt-10">
              {inbox.items.map((item) => (
                <div
                  key={item.label}
                  className="grid grid-cols-1 gap-0.5 border-t border-brand-midnight/15 py-4 md:grid-cols-[180px_minmax(0,1fr)] md:gap-6"
                >
                  <dt className="font-heading text-[17px] font-semibold">{item.label}</dt>
                  <dd className={`text-base ${MUTED}`}>{item.detail}</dd>
                </div>
              ))}
            </dl>
          </div>
          <InboxPacket packet={inbox.packet} />
        </div>
      </section>

      {/* Testimonials */}
      <section aria-label={copy.testimonials.label} className="pb-[72px] pt-[88px] md:pb-[120px] md:pt-[136px]">
        <div className={`${WRAP} grid grid-cols-1 gap-12 min-[1100px]:grid-cols-2 min-[1100px]:gap-x-[72px] min-[1100px]:gap-y-16`}>
          {copy.testimonials.quotes.map((choice) => (
            <Quote key={choice.author} choice={choice} />
          ))}
        </div>
      </section>

      {/* Poster wall */}
      <section aria-labelledby="cat-h" className={`${PANEL} overflow-hidden pb-6 pt-16 md:pb-8 md:pt-24`}>
        <div className={`${WRAP} grid grid-cols-1 items-end gap-5 min-[1100px]:grid-cols-[minmax(0,1fr)_minmax(0,440px)] min-[1100px]:gap-12`}>
          <h2 id="cat-h" className={`${H2} max-w-[14ch]`}>
            {posterWall.heading}
          </h2>
          <div className="flex min-[1100px]:justify-end">
            <Button cta={posterWall.cta} tone="primary" onDark />
          </div>
        </div>
        <PosterWall slugs={posterWall.shows} />
      </section>

      {/* Contact */}
      <section aria-labelledby="contact-h" className="pb-20 pt-24 md:pb-[136px] md:pt-40">
        <div className={WRAP}>
          <h2
            id="contact-h"
            className="max-w-[16ch] font-heading text-[clamp(40px,6.4vw,88px)] font-bold leading-[1.08] tracking-[-0.04em] [text-wrap:balance]"
          >
            <Rich text={contact.heading} emClassName={SKY_DISPLAY} />
          </h2>
          <div className="mt-10 grid grid-cols-1 items-end gap-7 md:grid-cols-[minmax(0,1fr)_auto] md:gap-12">
            <p className={`max-w-[56ch] text-[17px] md:text-[19px] ${MUTED}`}>{contact.body}</p>
            <div>
              <Button cta={contact.cta} tone="primary" />
            </div>
          </div>
        </div>
      </section>
    </div>
  )
}
