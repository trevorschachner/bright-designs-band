import { Button } from "@/components/ui/button"
import { ShowCard } from "@/components/features/shows/ShowCard"
import Testimonials from "@/components/features/testimonials"
import PageHero from "@/components/layout/page-hero"
import { H3, LEAD, SectionHead, WRAP } from "@/components/layout/section-head"
import Link from "next/link"
import { Metadata } from "next"
import { generateMetadata as buildMetadata, defaultSEOConfig } from "@/lib/seo/metadata"
import { getFeaturedShows } from "@/lib/services/shows"
import { BrowseByLinks } from "@/components/features/catalog/BrowseByLinks"
import { brand, serviceGroups } from "@/lib/content/brand"
import { homeContent as copy } from "@/lib/content/home"
import { parseEmphasis } from "@/lib/about-display"

export const metadata: Metadata = buildMetadata({ ...defaultSEOConfig, path: "/" })

// Copy lives in lib/content/home.ts.

const LINK = "rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"

// Revalidate every hour - service layer also caches for 1 hour
export const revalidate = 3600;

export default async function HomePage() {
  // Fetch cached featured shows from the service layer
  const featuredShows = await getFeaturedShows();
  const { hero, stats, featured, timing, services } = copy

  return (
    <div className="min-h-screen text-brand-midnight">
      {/* Hero */}
      <PageHero
        wide
        title={parseEmphasis(hero.headline).map((part, i) =>
          part.emphasis ? (
            <span key={i} className="text-brand-sky-deep">
              {part.text}
            </span>
          ) : (
            part.text
          ),
        )}
        subtitle={hero.body}
      >
        <Button variant="outline" size="lg" className="w-full sm:w-auto" asChild>
          <Link href={hero.secondary.href}>{hero.secondary.label}</Link>
        </Button>
        <Button size="lg" className="w-full sm:w-auto" asChild>
          <Link href={hero.primary.href}>{hero.primary.label}</Link>
        </Button>
      </PageHero>

      {/* Stats */}
      <section aria-label={stats.label} className="border-y border-border bg-muted/30 py-9 md:py-11">
        <dl className={`${WRAP} grid grid-cols-2 gap-x-8 gap-y-7 md:grid-cols-4`}>
          {stats.items.map((item) => (
            <div key={item.label} className="flex flex-col-reverse">
              <dt className="mt-1.5 text-[15px] font-medium text-muted-foreground">{item.label}</dt>
              <dd className="font-heading text-[clamp(32px,3.4vw,44px)] font-bold leading-none tracking-[-0.03em]">
                {item.value}
              </dd>
            </div>
          ))}
        </dl>
      </section>

      {/* Featured shows */}
      <section id="shows" aria-labelledby="shows-h" className="pb-16 pt-16 md:pb-20 md:pt-24">
        <div className={WRAP}>
          <SectionHead id="shows-h" heading={featured.heading}>
            <p className={LEAD}>{featured.intro}</p>
          </SectionHead>

          {featuredShows.length > 0 ? (
            <div className="plus-grid-3">
              {featuredShows.map((show) => (
                <ShowCard key={show.id} item={show} featured />
              ))}
            </div>
          ) : (
            <p className={LEAD}>{featured.empty.text}</p>
          )}

          <div className="mt-10 flex flex-col gap-5 border-t border-border pt-6 min-[1100px]:flex-row min-[1100px]:items-center min-[1100px]:justify-between">
            <BrowseByLinks />
            <Button variant="outline" size="lg" className="self-start" asChild>
              <Link href={featuredShows.length > 0 ? featured.cta.href : featured.empty.cta.href}>
                {featuredShows.length > 0 ? featured.cta.label : featured.empty.cta.label}
              </Link>
            </Button>
          </div>
        </div>
      </section>

      {/* Timing: the reason directors come back, then directors saying so */}
      <Testimonials heading={timing.quotesLabel}>
        <div className="grid gap-x-16 gap-y-10 min-[1100px]:grid-cols-[minmax(0,7fr)_minmax(0,4fr)] min-[1100px]:items-end">
          <p className="max-w-[24ch] font-heading text-[clamp(28px,3.4vw,46px)] font-bold leading-[1.16] tracking-[-0.03em] text-white md:max-w-none">
            {brand.timeliness}
          </p>
          <dl>
            {timing.dates.map(({ what, when }) => (
              <div key={what} className="flex items-baseline justify-between gap-6 border-t border-white/20 py-4 font-heading text-xl md:text-2xl">
                <dt className="font-medium text-white/80">{what}</dt>
                <dd className="text-right font-bold text-brand-sky">{when}</dd>
              </div>
            ))}
          </dl>
        </div>
      </Testimonials>

      {/* Services */}
      <section id="services" aria-labelledby="services-h" className="py-16 md:py-24">
        <div className={WRAP}>
          <SectionHead id="services-h" heading={services.heading}>
            <p className={LEAD}>{services.intro}</p>
          </SectionHead>
          {/* The eight services in their four groups, as on /services (lib/content/brand.ts). */}
          <div className="grid gap-x-10 gap-y-10 md:grid-cols-2 min-[1100px]:grid-cols-[3fr_3fr_2.4fr_2.4fr]">
            {serviceGroups.map((group) => (
              <div key={group.id} className="border-t-2 border-brand-midnight pt-5">
                <h3 className={H3}>
                  <Link href={`/services#${group.id}`} className={`${LINK} underline-offset-4 hover:underline`}>
                    {group.name}
                  </Link>
                </h3>
                {group.services.length > 1 ? (
                  <ul className="mt-4 space-y-3">
                    {group.services.map((service) => (
                      <li key={service.id}>
                        <Link href={`/services#${service.id}`} className={`${LINK} group block`}>
                          <span className="block font-heading text-[17px] font-semibold underline-offset-4 group-hover:underline">
                            {service.name}
                          </span>
                          <span className="block text-[15px] leading-normal text-muted-foreground">{service.short}</span>
                        </Link>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="mt-4 text-base text-muted-foreground">{group.summary}</p>
                )}
              </div>
            ))}
          </div>
          <Button size="lg" variant="outline" className="mt-10" asChild>
            <Link href={services.cta.href}>{services.cta.label}</Link>
          </Button>
        </div>
      </section>

      {/* Structured data for this page comes from the root layout (Organization,
          WebSite and the business with its service catalog). Each service's own
          Service node lives on /services. */}
    </div>
  );
}
