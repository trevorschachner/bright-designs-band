import { Button } from "@/components/ui/button"
import { ShowCard } from "@/components/features/shows/ShowCard"
import Testimonials from "@/components/features/testimonials"
import { JsonLd } from "@/components/features/seo/JsonLd"
import PageHero from "@/components/layout/page-hero"
import Link from "next/link"
import { Metadata } from "next"
import { generateMetadata as buildMetadata, defaultSEOConfig } from "@/lib/seo/metadata"
import { marchingBandSchemas } from "@/lib/seo/structured-data"
import { getFeaturedShows } from "@/lib/services/shows"

export const metadata: Metadata = buildMetadata({ ...defaultSEOConfig, path: "/" })

// Revalidate every hour - service layer also caches for 1 hour
export const revalidate = 3600;

export default async function HomePage() {
  // Fetch cached featured shows from the service layer
  const featuredShows = await getFeaturedShows();

  // Music and drill are separate services; a band can book either one on its own.
  const homeServices = [
    {
      title: "Full show design",
      description:
        "Concept, music, drill and visual design as one show, built around what your students already do well.",
    },
    {
      title: "Music",
      description:
        "Custom wind, percussion and sound design written for your band's size and skill level. Start from a blank page or from movements we have already arranged.",
    },
    {
      title: "Drill",
      description:
        "Drill and choreography your students can learn, clean and perform with confidence.",
    },
    {
      title: "Program coordination",
      description:
        "One point of contact for the whole design team, from the first call to the end of the season.",
    },
  ]

  return (
    <div className="min-h-screen">
      {/* Hero Section */}
      <PageHero
        title={<>Student centered <span className="text-brand-sky-deep">marching band design.</span></>}
        subtitle={
          "We design marching band shows that help students shine. More than 100 shows performed nationwide, in every competitive circuit."
        }
      >
        <div className="flex flex-col sm:flex-row gap-4 justify-center max-w-lg mx-auto">
          <Button variant="outline" size="lg" asChild>
            <Link href="/contact">Contact us</Link>
          </Button>
          <Button size="lg" asChild>
            <Link href="/shows">View our shows</Link>
          </Button>
        </div>
      </PageHero>

      {/* Stats Section */}
      <section className="py-16 sm:py-20 border-y border-border bg-muted/30">
        <div className="plus-container">
          <div className="grid grid-cols-2 gap-8 sm:gap-12 lg:grid-cols-4 lg:gap-16">
            <div className="text-center">
              <div className="text-4xl sm:text-5xl font-heading font-bold tracking-tight text-brand-midnight mb-3">10+</div>
              <div className="text-sm sm:text-base text-muted-foreground font-medium">Years Experience</div>
            </div>
            <div className="text-center">
              <div className="text-4xl sm:text-5xl font-heading font-bold tracking-tight text-brand-midnight mb-3">50+</div>
              <div className="text-sm sm:text-base text-muted-foreground font-medium">Ensembles Served</div>
            </div>
            <div className="text-center">
              <div className="text-4xl sm:text-5xl font-heading font-bold tracking-tight text-brand-midnight mb-3">75+</div>
              <div className="text-sm sm:text-base text-muted-foreground font-medium">Custom Shows</div>
            </div>
            <div className="text-center">
              <div className="text-4xl sm:text-5xl font-heading font-bold tracking-tight text-brand-midnight mb-3">250+</div>
              <div className="text-sm sm:text-base text-muted-foreground font-medium">Arrangements</div>
            </div>
          </div>
          <div className="text-center mt-8">
            <Button variant="outline" asChild>
              <Link href="/services#process">See our design process</Link>
            </Button>
          </div>
        </div>
      </section>

      {/* Testimonials Section */}
      <Testimonials />

      {/* Show Catalog Preview */}
      <section id="shows" className="plus-section bg-background">
        <div className="plus-container">
          <div className="text-center mb-16">
            <h2 className="plus-h2 mb-4">Featured Shows</h2>
            <p className="plus-body-lg max-w-2xl mx-auto">
              Recent shows from our catalog. Press play to hear a preview.
            </p>
          </div>

          {/* Show Grid - Featured Shows Only */}
          {featuredShows.length > 0 ? (
            <div className="plus-grid-3">
              {featuredShows.map((show) => (
              <ShowCard key={show.id} item={show} featured />
            ))}
          </div>
          ) : (
            <div className="text-center py-12">
              <p className="plus-body-lg text-muted-foreground mb-6">No featured shows right now.</p>
              <Button variant="outline" asChild>
                <Link href="/shows">Browse all shows</Link>
              </Button>
            </div>
          )}

          <div className="text-center mt-12">
            <Button variant="outline" size="lg" asChild>
              <Link href="/shows">View all shows</Link>
            </Button>
          </div>
        </div>
      </section>

      {/* Services */}
      <section id="services" className="plus-section bg-muted/30">
        <div className="plus-container">
          <div className="max-w-4xl">
            <h2 className="plus-h2 mb-10">Design services</h2>
            <dl className="grid gap-x-12 sm:grid-cols-2">
              {homeServices.map(({ title, description }) => (
                <div key={title} className="border-t border-border py-6">
                  <dt className="plus-h4 mb-2">{title}</dt>
                  <dd className="text-base leading-7 text-muted-foreground">{description}</dd>
                </div>
              ))}
            </dl>
            <Button size="lg" variant="outline" className="mt-6" asChild>
              <Link href="/services">See our services</Link>
            </Button>
          </div>
        </div>
      </section>

      {/* Structured data. The show-design and arrangement service schemas
          live on the /shows and /arrangements layouts; the FAQPage schema lives
          on /faqs, which renders that copy (this page has no FAQ section). */}
      <JsonLd data={[marchingBandSchemas.drillService, marchingBandSchemas.programCoordination]} />
    </div>
  );
}