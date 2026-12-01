import Image from "next/image"
import Link from "next/link"

import { aboutContent as copy } from "@/lib/content/about"
import { team, type TeamMember } from "@/lib/data/team"
import { colleagues } from "@/lib/data/colleagues"
import { clients } from "@/lib/data/clients"
import { testimonials } from "@/lib/data/testimonials"
import {
  firstSentence,
  initials,
  parseEmphasis,
  schoolPlace,
  shortSchoolName,
  splitRole,
} from "@/lib/about-display"

// Copy lives in lib/content/about.ts; metadata in app/about/layout.tsx.

// Body text tones on brand-midnight (#1A244D): #D3D7E6 is ~10:1, #AEB5CF ~7:1.
const TEXT_2 = "text-[#D3D7E6]"
const TEXT_3 = "text-[#AEB5CF]"
const LINE = "border-white/[.16]"
const WRAP = "mx-auto max-w-[1240px] px-5 md:px-8"
const FOCUS =
  "focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-[3px]"
const GRID_BG = (color: string, size: number) => ({
  backgroundImage: `linear-gradient(${color} 1px, transparent 1px), linear-gradient(90deg, ${color} 1px, transparent 1px)`,
  backgroundSize: `${size}px ${size}px`,
})

/** Renders **emphasis** markup from the content module. */
function Rich({ text, emphasisClassName }: { text: string; emphasisClassName: string }) {
  return (
    <>
      {parseEmphasis(text).map((part, i) =>
        part.emphasis ? (
          <span key={i} className={emphasisClassName}>
            {part.text}
          </span>
        ) : (
          part.text
        ),
      )}
    </>
  )
}

function SectionHead({ id, heading, intro }: { id: string; heading: string; intro: string }) {
  return (
    <div
      className={`mb-6 flex flex-col items-start gap-3 border-b-2 ${LINE} pb-7 md:flex-row md:items-end md:justify-between md:gap-8`}
    >
      <h2
        id={id}
        className="font-heading text-[clamp(36px,4.6vw,64px)] font-bold leading-[1.06] tracking-[-0.03em] text-white [text-wrap:balance]"
      >
        {heading}
      </h2>
      <p className={`max-w-[40ch] text-base ${TEXT_3} md:text-right`}>{intro}</p>
    </div>
  )
}

/** Headshot, or an initials tile when the member has no photo yet. */
function Portrait({ member }: { member: TeamMember }) {
  const shape = "relative aspect-[4/5] w-full overflow-hidden rounded-[20px]"
  if (member.headshot) {
    return (
      <div className={`${shape} bg-[#2B3870]`}>
        <Image
          src={member.headshot}
          alt={member.name}
          fill
          sizes="(min-width: 1024px) 400px, (min-width: 768px) 40vw, 280px"
          className="object-cover"
        />
      </div>
    )
  }
  return (
    <div
      role="img"
      aria-label={`${member.name} (no photo yet)`}
      className={`${shape} flex flex-col justify-between bg-brand-sky p-5 text-brand-midnight md:p-7`}
      style={GRID_BG("rgba(26,36,77,.12)", 32)}
    >
      <span
        aria-hidden="true"
        className="font-heading text-[clamp(96px,11vw,168px)] font-bold leading-[0.9] tracking-[-0.05em]"
      >
        {initials(member.name)}
      </span>
      <span aria-hidden="true" className="max-w-[22ch] font-heading text-[15px] font-semibold leading-[1.4]">
        {member.name}
        <br />
        {member.role}
      </span>
    </div>
  )
}

function Member({ member }: { member: TeamMember }) {
  const { title, crafts } = splitRole(member.role)
  return (
    <article
      className={`grid grid-cols-1 gap-7 py-12 md:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)] md:gap-10 md:py-[72px] lg:grid-cols-[minmax(0,4fr)_minmax(0,7fr)] lg:gap-16 [&+&]:border-t [&+&]:border-white/[.16]`}
    >
      <div className="max-w-[280px] self-start md:sticky md:top-24 md:max-w-none">
        <Portrait member={member} />
      </div>
      <div>
        <h3 className="font-heading text-[clamp(38px,4.4vw,60px)] font-bold leading-[1.06] tracking-[-0.035em] text-white [text-wrap:balance]">
          {member.name}
        </h3>
        <p className="mt-5 flex max-w-[520px] flex-col gap-1 border-t-2 border-dotted border-white/[.28] pt-4 font-heading text-[17px]">
          <span className="font-semibold text-white">{title}</span>
          {crafts.length > 0 && <span className="font-medium text-brand-sky">{crafts.join(" · ")}</span>}
        </p>
        <p className="my-6 max-w-[24ch] font-heading text-[clamp(24px,2.5vw,34px)] font-semibold italic leading-[1.25] tracking-[-0.02em] text-brand-electric md:mb-8 md:mt-9">
          {member.tagline}
        </p>
        <div className={`max-w-[64ch] space-y-[18px] text-[17px] leading-[1.65] ${TEXT_2}`}>
          {member.bio.map((paragraph, i) => (
            <p key={i}>{paragraph}</p>
          ))}
        </div>
      </div>
    </article>
  )
}

export default function AboutPage() {
  const quote = testimonials.find((t) => t.author === copy.pullQuote.author)
  const quoteText = quote && (copy.pullQuote.firstSentenceOnly ? firstSentence(quote.content) : quote.content)

  return (
    <div className="bg-brand-midnight pb-2 text-white selection:bg-brand-electric selection:text-brand-midnight md:pb-4">
      {/* Opening: headline, subtitle and the story in program columns */}
      <section className="pb-14 pt-[72px] md:pb-28 md:pt-[120px]" style={GRID_BG("rgba(255,255,255,.045)", 48)}>
        <div className={WRAP}>
          <h1 className="max-w-[13ch] font-heading text-[clamp(46px,7.4vw,104px)] font-bold leading-none tracking-[-0.04em] [text-wrap:balance]">
            <Rich text={copy.intro.headline} emphasisClassName="text-brand-sky" />
          </h1>
          <p className="mt-7 max-w-[36ch] font-heading text-[clamp(19px,1.8vw,24px)] font-medium leading-[1.4] tracking-[-0.01em] text-brand-electric">
            {copy.intro.subtitle}
          </p>
          <div
            className={`mt-12 grid grid-cols-1 gap-5 border-t-2 ${LINE} pt-8 md:mt-20 lg:grid-cols-3 lg:gap-10`}
          >
            {copy.intro.story.map((paragraph, i) => (
              <p
                key={i}
                className={`text-[16.5px] leading-[1.65] md:text-[17px] ${TEXT_2} ${i === 0 ? "first-line:font-medium first-line:text-white" : ""}`}
              >
                <Rich text={paragraph} emphasisClassName="font-semibold text-white" />
              </p>
            ))}
          </div>
        </div>
      </section>

      {/* Team, as "Written by" credits */}
      <section aria-labelledby="team-h" className="pb-16 pt-10">
        <div className={WRAP}>
          <SectionHead id="team-h" heading={copy.team.heading} intro={copy.team.intro} />
          {team.map((member) => (
            <Member key={member.name} member={member} />
          ))}
        </div>
      </section>

      {/* Pull quote */}
      {quote && (
        <figure className="mx-2 rounded-[20px] bg-brand-electric py-16 text-brand-midnight md:mx-4 md:rounded-3xl md:py-[104px]">
          <div className={WRAP}>
            <blockquote className="max-w-[30ch] font-heading text-[clamp(28px,3.4vw,48px)] font-semibold leading-[1.2] tracking-[-0.025em]">
              &ldquo;{quoteText}&rdquo;
            </blockquote>
            <figcaption className="mt-8 text-base">
              <span className="block font-heading text-[19px] font-semibold">{quote.author}</span>
              {quote.title}, {quote.school}
            </figcaption>
          </div>
        </figure>
      )}

      {/* Colleagues roll */}
      <section aria-labelledby="roll-h" className="pb-8 pt-[88px] md:pb-12 md:pt-32">
        <div className={WRAP}>
          <SectionHead id="roll-h" heading={copy.colleagues.heading} intro={copy.colleagues.intro} />
          <ul className="columns-1 gap-5 pt-6 min-[361px]:columns-2 md:gap-12 lg:columns-3">
            {colleagues.map((c) => (
              <li key={c.name} className="break-inside-avoid py-3.5">
                <span className="block font-heading text-lg font-semibold leading-[1.2] tracking-[-0.02em] md:text-[22px]">
                  {c.link ? (
                    <Link href={c.link} target="_blank" rel="noopener noreferrer" className={`${FOCUS} rounded focus-visible:outline-brand-sky underline-offset-4 hover:underline`}>
                      {c.name}
                    </Link>
                  ) : (
                    c.name
                  )}
                </span>
                <span className="mt-1 block text-sm leading-[1.4] text-brand-sky md:text-[15px]">{c.role}</span>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* Schools */}
      <section aria-labelledby="perf-h" className="pb-[88px] pt-16 md:pb-[120px] md:pt-24">
        <div className={WRAP}>
          <SectionHead id="perf-h" heading={copy.schools.heading} intro={copy.schools.intro} />
          <ul className="columns-1 gap-12 pt-6 lg:columns-2">
            {clients.map((school) => (
              <li
                key={school.name}
                className={`flex break-inside-avoid justify-between gap-4 border-b ${LINE} py-3 font-heading text-base font-medium md:text-lg`}
              >
                {shortSchoolName(school.name)}
                <span className={`whitespace-nowrap text-right text-[15px] font-light ${TEXT_3}`}>
                  {schoolPlace(school.name, school.location)}
                </span>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* Closing call */}
      <section
        aria-labelledby="call-h"
        className="mx-2 rounded-[20px] bg-brand-lampshade py-16 text-brand-midnight md:mx-4 md:rounded-3xl md:py-24"
      >
        <div className={`${WRAP} grid grid-cols-1 items-end gap-12 lg:grid-cols-[minmax(0,1fr)_auto]`}>
          <div>
            <h2
              id="call-h"
              className="max-w-[15ch] font-heading text-[clamp(36px,5vw,72px)] font-bold leading-[1.06] tracking-[-0.04em] [text-wrap:balance]"
            >
              {copy.call.heading}
            </h2>
            <p className="mt-5 max-w-[52ch] text-lg text-[#3B4366]">{copy.call.body}</p>
          </div>
          <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap">
            <Link
              href={copy.call.primary.href}
              className={`${FOCUS} focus-visible:outline-brand-midnight inline-flex min-h-12 items-center justify-center rounded-[10px] bg-brand-electric px-6 font-heading text-base font-semibold text-brand-midnight transition-transform duration-150 active:scale-[.97]`}
            >
              {copy.call.primary.label}
            </Link>
            <Link
              href={copy.call.secondary.href}
              className={`${FOCUS} focus-visible:outline-brand-midnight inline-flex min-h-12 items-center justify-center rounded-[10px] border-[1.5px] border-brand-midnight/35 px-6 font-heading text-base font-semibold text-brand-midnight transition-transform duration-150 active:scale-[.97]`}
            >
              {copy.call.secondary.label}
            </Link>
          </div>
        </div>
      </section>
    </div>
  )
}
