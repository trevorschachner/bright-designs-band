import Image from "next/image"
import Link from "next/link"

import { aboutContent as copy } from "@/lib/content/about"
import { team, type TeamMember } from "@/lib/data/team"
import { colleagues } from "@/lib/data/colleagues"
import { clients } from "@/lib/data/clients"
import { testimonials } from "@/lib/data/testimonials"
import { clientReach, fillReach, firstSentence, initials, schoolPlace, shortSchoolName, splitRole } from "@/lib/about-display"

import PageHero from "@/components/layout/page-hero"
import { SectionHead, WRAP } from "@/components/layout/section-head"

function Member({ member }: { member: TeamMember }) {
  const { title, crafts } = splitRole(member.role)
  return (
    <article className="grid grid-cols-[88px_minmax(0,1fr)] items-center gap-5 border-t py-7 sm:grid-cols-[144px_minmax(0,1fr)] lg:gap-x-6 lg:items-end">
      <div className="aspect-square overflow-hidden sm:row-span-2 sm:self-start rounded-lg bg-brand-sky">
        {member.headshot ? (
          <Image src={member.headshot} alt="" width={180} height={180} className="w-full" />
        ) : (
          <span className="grid h-full place-items-center text-2xl">{initials(member.name)}</span>
        )}
      </div>
      <div>
        <h3 className="font-heading text-2xl font-bold leading-tight tracking-tight sm:text-3xl">{member.name}</h3>
        <p className="mt-2 font-medium">{title}</p>
        {crafts.length > 0 && <p className="text-sm text-muted-foreground sm:text-base">{crafts.join(" · ")}</p>}
      </div>
      <details className="col-span-full sm:self-start sm:col-start-2 sm:col-end-3">
        <summary className="w-fit cursor-pointer rounded-sm font-medium underline underline-offset-4 focus-visible:ring-2 focus-visible:ring-ring">
          {copy.team.bioLabel}
          <span className="sr-only"> for {member.name}</span>
        </summary>
        <div className="mt-5 max-w-[68ch] space-y-4 leading-relaxed text-foreground">
          {member.bio.map((paragraph) => (
            <p key={paragraph}>{paragraph}</p>
          ))}
        </div>
      </details>
    </article>
  )
}

export default function AboutPage() {
  const quote = testimonials.find((t) => t.author === copy.pullQuote.author)
  const quoteText = quote && (copy.pullQuote.firstSentenceOnly ? firstSentence(quote.content) : quote.content)

  return (
    <div className="bg-white text-brand-midnight">
      <PageHero wide title={copy.intro.headline} subtitle={copy.intro.subtitle} />
      <section aria-label="Our story" className="pb-16">
        <div className={WRAP}>
          <div className="max-w-[68ch] space-y-5 text-lg leading-relaxed">
            {copy.intro.story.map((paragraph) => (
              <p key={paragraph}>{paragraph}</p>
            ))}
          </div>
        </div>
      </section>
      <section aria-labelledby="team-h" className="pb-16">
        <div className={WRAP}>
          <SectionHead id="team-h" label={copy.team.label} heading={copy.team.heading}>
            <p className="text-lg text-muted-foreground">{copy.team.intro}</p>
          </SectionHead>
          <div className="grid items-start gap-x-10 lg:grid-cols-2">
            {team.map((member) => (
              <Member key={member.name} member={member} />
            ))}
          </div>
        </div>
      </section>

      {/* Pull quote */}
      {quote && (
        <figure className="mx-2 rounded-[20px] bg-brand-midnight py-16 text-white md:mx-4 md:rounded-3xl md:py-[104px]">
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
          <SectionHead id="roll-h" heading={copy.colleagues.heading}>
            <p className="text-lg text-muted-foreground">{copy.colleagues.intro}</p>
          </SectionHead>
          <ul className="columns-1 gap-5 pt-6 min-[361px]:columns-2 md:gap-12 lg:columns-3">
            {colleagues.map((c) => (
              <li key={c.name} className="break-inside-avoid py-3.5">
                <span className="block font-heading text-lg font-semibold leading-[1.2] tracking-[-0.02em] md:text-[22px]">
                  {c.link ? (
                    <Link
                      href={c.link}
                      target="_blank"
                      rel="noopener noreferrer"
                      className={`rounded focus-visible:ring-2 focus-visible:ring-ring underline-offset-4 hover:underline`}
                    >
                      {c.name}
                    </Link>
                  ) : (
                    c.name
                  )}
                </span>
                <span className="mt-1 block text-sm leading-[1.4] text-muted-foreground md:text-[15px]">{c.role}</span>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* Schools */}
      <section aria-labelledby="perf-h" className="pb-[88px] pt-16 md:pb-[120px] md:pt-24">
        <div className={WRAP}>
          <SectionHead id="perf-h" label={copy.schools.label} heading={fillReach(copy.schools.heading, clientReach(clients))}>
            <Link href="/contact" className="text-lg underline underline-offset-4">
              {copy.schools.intro}
            </Link>
          </SectionHead>
          <ul className="columns-1 gap-12 pt-6 lg:columns-2">
            {clients.map((school) => (
              <li
                key={school.name}
                className={`flex break-inside-avoid justify-between gap-4 border-b border-border py-3 font-heading text-base font-medium md:text-lg`}
              >
                {shortSchoolName(school.name)}
                <span className={`text-right text-[15px] font-light text-muted-foreground`}>
                  {schoolPlace(school.name, school.location)}
                </span>
              </li>
            ))}
          </ul>
        </div>
      </section>
    </div>
  )
}
