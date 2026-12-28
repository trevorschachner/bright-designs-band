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
import { clients } from "@/lib/data/clients"
import { clientReach, fillReach } from "@/lib/about-display"

export const metadata: Metadata = buildMetadata({ ...defaultSEOConfig, path: "/" })

// Copy lives in lib/content/home.ts.

// Revalidate every hour - service layer also caches for 1 hour
export const revalidate = 3600;

export default async function HomePage() {
  // Fetch cached featured shows from the service layer
  const featuredShows = await getFeaturedShows();
  const { hero, featured, services } = copy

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
        title={<span className="block first-line:text-brand-sky-deep">{brand.idea}</span>}
        subtitle={hero.body}
      >
        <Button variant="outline" size="lg" className="flex-1 sm:flex-none" asChild>
          <Link href={hero.secondary.href}>{hero.secondary.label}</Link>
        </Button>
        <Button size="lg" className="flex-1 sm:flex-none" asChild>
          <Link href={hero.primary.href}>{hero.primary.label}</Link>
        </Button>
      </PageHero>

      {/* Featured shows */}
      <section id="shows" aria-labelledby="shows-h" className="pb-16 md:pb-24">
        <div className={WRAP}>
          <SectionHead id="shows-h" label={featured.label} heading={featured.heading}>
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

      <Testimonials />

      {/* Services */}
      <section id="services" aria-labelledby="services-h" className="bg-muted/30 py-16 md:py-24">
        <div className={WRAP}>
          <SectionHead id="services-h" label={services.label} heading={services.heading}>
            <p className={LEAD}>{services.intro}</p>
            <p className={`${LEAD} mt-3`}>{fillReach(services.reach, clientReach(clients))}</p>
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
