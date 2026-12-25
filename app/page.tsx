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
import { serviceGroups } from "@/lib/content/brand"
import { homeContent as copy } from "@/lib/content/home"
import { parseEmphasis } from "@/lib/about-display"

export const metadata: Metadata = buildMetadata({ ...defaultSEOConfig, path: "/" })

// Copy lives in lib/content/home.ts.

// Revalidate every hour - service layer also caches for 1 hour
export const revalidate = 3600;

export default async function HomePage() {
  // Fetch cached featured shows from the service layer
  const featuredShows = await getFeaturedShows();
  const { hero, stats, featured, services } = copy

  // The same four groups, in the same order, as /services (lib/content/brand.ts).
  const homeServices = serviceGroups.map(({ id, name, summary }) => ({
    title: name,
    description: summary,
    href: `/services#${id}`,
  }))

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
      <section aria-label={stats.label} className="border-y border-border bg-muted/30 py-14 md:py-16">
        <div className={`${WRAP} flex flex-col gap-8 min-[1100px]:flex-row min-[1100px]:items-end min-[1100px]:justify-between`}>
          <dl className="grid grid-cols-2 gap-x-8 gap-y-8 md:grid-cols-4 md:gap-x-14">
            {stats.items.map((item) => (
              <div key={item.label} className="flex flex-col-reverse">
                <dt className="mt-2 text-[15px] font-medium text-muted-foreground">{item.label}</dt>
                <dd className="font-heading text-[clamp(36px,4.2vw,56px)] font-bold leading-none tracking-[-0.03em]">
                  {item.value}
                </dd>
              </div>
            ))}
          </dl>
          <Button variant="outline" className="self-start min-[1100px]:self-auto" asChild>
            <Link href={stats.cta.href}>{stats.cta.label}</Link>
          </Button>
        </div>
      </section>

      {/* Testimonials */}
      <Testimonials />

      {/* Featured shows */}
      <section id="shows" aria-labelledby="shows-h" className="pb-16 pt-[88px] md:pb-24 md:pt-32">
        <div className={WRAP}>
          <SectionHead id="shows-h" heading={featured.heading} rule>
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

      {/* Services */}
      <section id="services" aria-labelledby="services-h" className="bg-muted/30 pb-16 pt-[88px] md:pb-24 md:pt-32">
        <div className={WRAP}>
          <SectionHead id="services-h" heading={services.heading}>
            <p className={LEAD}>{services.intro}</p>
          </SectionHead>
          <dl className="grid gap-x-12 md:grid-cols-2">
            {homeServices.map(({ title, description, href }) => (
              <div key={title} className="border-t border-border py-7">
                <dt className={H3}>
                  <Link
                    href={href}
                    className="rounded-sm underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    {title}
                  </Link>
                </dt>
                <dd className="mt-2 max-w-[52ch] text-base text-muted-foreground">{description}</dd>
              </div>
            ))}
          </dl>
          <Button size="lg" variant="outline" className="mt-6" asChild>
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
