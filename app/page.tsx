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

export const metadata: Metadata = buildMetadata({ ...defaultSEOConfig, path: "/" })

// Copy lives in lib/content/home.ts.

// Revalidate every hour - service layer also caches for 1 hour
export const revalidate = 3600;

export default async function HomePage() {
  // Fetch cached featured shows from the service layer
  const featuredShows = await getFeaturedShows();
  const { hero, paths, featured, services } = copy

  // The same four groups, in the same order, as /services (lib/content/brand.ts).
  const homeServices = serviceGroups.map(({ id, name, summary }) => ({
    title: name,
    description: summary,
    href: `/services#${id}`,
  }))

  // The three things a director does in the show builder (/build).
  const buildSteps = [
    {
      title: "Pick your movements",
      description: "Add arrangements from any show in the catalog and put them in order.",
    },
    {
      title: "Ask for changes",
      description:
        "Tell us what to rework for your students, and name a new piece if you still need an opener or a closer.",
    },
    {
      title: "Send it to us",
      description: "We look it over with you and send back a quote.",
    },
  ]

  return (
    <div className="min-h-screen text-brand-midnight">
      {/* Hero */}
      <PageHero
        wide
        title={<span className="block first-line:text-brand-sky-deep">{brand.idea}</span>}
        subtitle={
          <>
            {hero.body}
            <Link href="/about#perf-h" className="mt-4 block text-base font-medium text-brand-midnight underline underline-offset-4">
              {hero.results}
            </Link>
          </>
        }
      >
        <Button variant="outline" size="lg" className="flex-1 sm:flex-none" asChild>
          <Link href={hero.secondary.href}>{hero.secondary.label}</Link>
        </Button>
        <Button size="lg" className="flex-1 sm:flex-none" asChild>
          <Link href={hero.primary.href}>{hero.primary.label}</Link>
        </Button>
      </PageHero>

      {/* The two ways in: a catalog show or a custom one */}
      <section aria-labelledby="paths-h" className="pb-16 md:pb-24">
        <div className={WRAP}>
          <h2 id="paths-h" className="sr-only">{paths.heading}</h2>
          <div className="grid gap-x-12 md:grid-cols-2">
            {paths.items.map(({ title, body, cta }) => (
              <div key={title} className="border-t border-border py-7">
                <h3 className={H3}>{title}</h3>
                <p className="mt-3 max-w-[52ch] text-lg leading-relaxed text-muted-foreground">{body}</p>
                <Link href={cta.href} className="mt-4 inline-block text-base font-medium text-brand-midnight underline underline-offset-4">
                  {cta.label}
                </Link>
              </div>
            ))}
          </div>
        </div>
      </section>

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

      {/* Build your own show: the way into the builder (/build) */}
      <section id="build" className="plus-section bg-brand-midnight text-white">
        <div className="plus-container">
          <div className="grid gap-12 lg:grid-cols-2 lg:items-center">
            <div>
              <h2 className="plus-h2 mb-4 !text-white">Build your own show</h2>
              <p className="text-lg leading-relaxed text-white/80 max-w-xl">
                Pick the movements you like from our library and we&apos;ll make them one show for your band.
                We don&apos;t call it a box show, because we still rework it for your students.
              </p>
              <div className="mt-8 flex flex-col sm:flex-row sm:items-center gap-4">
                <Button size="lg" className="bg-white text-brand-midnight hover:bg-white/90" asChild>
                  <Link href="/build">Open the show builder</Link>
                </Button>
                <Link href="/arrangements" className="text-base font-medium text-white underline underline-offset-4 hover:text-white/80">
                  Browse arrangements
                </Link>
              </div>
            </div>
            <ol className="space-y-0">
              {buildSteps.map(({ title, description }, index) => (
                <li key={title} className="flex gap-5 border-t border-white/20 py-6">
                  <span className="font-heading text-2xl font-bold text-brand-sky" aria-hidden="true">{index + 1}</span>
                  <div>
                    <h3 className="font-heading text-lg font-bold text-white mb-1">{title}</h3>
                    <p className="text-base leading-7 text-white/80">{description}</p>
                  </div>
                </li>
              ))}
            </ol>
          </div>
        </div>
      </section>

      <Testimonials />

      {/* Services */}
      <section id="services" aria-labelledby="services-h" className="bg-muted/30 py-16 md:py-24">
        <div className={WRAP}>
          <SectionHead id="services-h" label={services.label} heading={services.heading}>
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
