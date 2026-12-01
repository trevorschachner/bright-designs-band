import { notFound } from "next/navigation";
import { getCollectionBySlug } from "@/lib/collections";
import { getPublishedCollection, publishedCollections } from "@/lib/services/collections";
import { getShowsByFilter } from "@/lib/services/shows";
import { getCollectionContent } from "@/lib/content/collections";
import { parseProgramNotes, type ProgramNotes as ParsedNotes } from "@/lib/content/program-notes";
import { ProgramNotes } from "@/components/features/program-notes";
import { JsonLd } from "@/components/features/seo/JsonLd";
import { createBreadcrumbSchema, createFAQSchema, createCollectionPageSchema } from "@/lib/seo/structured-data";
import { ShowCard } from "@/components/features/shows/ShowCard";
import { Button } from "@/components/ui/button";
import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { contactHref } from "@/lib/contact-link";
import { Metadata } from "next";
import { generateMetadata as buildMetadata } from "@/lib/seo/metadata";

export const revalidate = 3600;

export async function generateStaticParams() {
  try {
    return (await publishedCollections()).map((collection) => ({ slug: collection.slug }));
  } catch {
    return [];
  }
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const collection = getCollectionBySlug(slug);

  if (!collection) {
    return buildMetadata({ title: "Collection not found", description: "This collection does not exist.", noindex: true });
  }

  return buildMetadata({
    title: collection.title,
    description: collection.description,
    keywords: collection.keywords,
    path: `/collections/${slug}`,
  });
}

/** The intro minus its first paragraph (which is the hero lede). */
function restOfIntro(notes: ParsedNotes): ParsedNotes {
  const sections = notes.sections
    .map((section, i) => (i === 0 ? { ...section, blocks: section.blocks.slice(1) } : section))
    .filter((section) => section.heading !== null || section.blocks.length > 0);
  return { ...notes, sections };
}

export default async function CollectionPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const collection = await getPublishedCollection(slug);
  if (!collection) {
    notFound();
  }

  const shows = await getShowsByFilter(collection.filter);
  const { intro, faq } = getCollectionContent(slug);
  const notes = parseProgramNotes(intro);
  const firstBlock = notes.sections[0]?.blocks[0];
  const lede = firstBlock && firstBlock.kind === "p" ? firstBlock.text : collection.description;
  const rest = restOfIntro(notes);
  const published = await publishedCollections();
  const related = collection.relatedCollections
    .map((s) => published.find((c) => c.slug === s))
    .filter((c): c is NonNullable<typeof c> => Boolean(c));

  const schemas = [
    createBreadcrumbSchema([
      { name: "Home", url: "/" },
      { name: "Shows", url: "/shows" },
      { name: "Collections", url: "/collections" },
      { name: collection.h1, url: `/collections/${slug}` },
    ]),
    createCollectionPageSchema({
      name: collection.h1,
      description: collection.description,
      url: `/collections/${slug}`,
      items: shows.map((s) => ({ name: s.title, url: `/shows/${s.slug}` })),
    }),
    ...(faq.length > 0 ? [createFAQSchema(faq)] : []),
  ];

  return (
    <div className="min-h-screen">
      <JsonLd data={schemas} />
      {/* Hero: short, so the first row of shows starts on the first screen. */}
      <section className="border-b border-border bg-background">
        <div className="container mx-auto px-4 py-8 sm:py-12">
          <div className="max-w-3xl">
            <nav aria-label="Breadcrumb" className="mb-4 text-sm text-muted-foreground">
              <ol className="flex flex-wrap items-center gap-1.5">
                <li>
                  <Link href="/shows" className="underline-offset-4 hover:underline hover:text-foreground">Shows</Link>
                </li>
                <li aria-hidden="true"><ChevronRight className="w-4 h-4" /></li>
                <li>
                  <Link href="/collections" className="underline-offset-4 hover:underline hover:text-foreground">Collections</Link>
                </li>
                <li aria-hidden="true"><ChevronRight className="w-4 h-4" /></li>
                <li aria-current="page" className="font-medium text-foreground">{collection.h1}</li>
              </ol>
            </nav>

            {/* Specific H1 for SEO */}
            <h1 className="text-3xl sm:text-4xl lg:text-5xl font-heading font-bold tracking-tight mb-4 text-brand-midnight">
              {collection.h1}
            </h1>

            <p className="text-base sm:text-lg text-muted-foreground mb-6 leading-relaxed">
              {lede}
            </p>

            <p className="text-sm text-foreground/80 mb-6">
              Every show here is for sale as-is, as arrangements for a build-your-own show, or as the start of a partial
              custom show. Pricing is quoted per program.
            </p>

            <div className="flex flex-wrap gap-3">
              <Button asChild>
                <Link href={contactHref(`Collection: ${collection.h1}`)}>Ask about a show in this collection</Link>
              </Button>
              <Button variant="outline" asChild>
                <Link href="/shows">See all shows</Link>
              </Button>
            </div>
          </div>
        </div>
      </section>

      {/* Show List */}
      <section className="py-8 sm:py-12 bg-background">
        <div className="container mx-auto px-4">
          {shows.length > 0 ? (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-6 lg:grid-cols-3">
              {shows.map((show) => (
                <ShowCard key={show.id} item={show} />
              ))}
            </div>
          ) : (
            <div className="text-center py-12 bg-muted/30 rounded-xl border border-border">
              <h2 className="text-xl font-bold mb-2">No shows in this collection yet</h2>
              <p className="text-muted-foreground mb-6">The full catalog has every show we have for sale.</p>
              <Button asChild>
                <Link href="/shows">See all shows</Link>
              </Button>
            </div>
          )}
        </div>
      </section>

      {rest.sections.length > 0 && (
        <section className="py-12 border-t border-border bg-muted/10">
          <div className="container mx-auto px-4 max-w-3xl">
            <h2 className="text-2xl font-heading font-bold mb-4">About these shows</h2>
            <ProgramNotes notes={rest} />
          </div>
        </section>
      )}

      {faq.length > 0 && (
        <section className="py-12 border-t border-border">
          <div className="container mx-auto px-4 max-w-3xl">
            <h2 className="text-2xl font-heading font-bold mb-6">Questions directors ask</h2>
            {faq.map((item) => (
              <div key={item.question} className="mb-6">
                <h3 className="text-lg font-heading font-semibold mb-2">{item.question}</h3>
                <p className="text-muted-foreground leading-relaxed">{item.answer}</p>
              </div>
            ))}
          </div>
        </section>
      )}

      {(related.length > 0 || collection.relatedArticles.length > 0) && (
        <section className="py-12 border-t border-border bg-muted/10">
          <div className="container mx-auto px-4 max-w-3xl">
            {related.length > 0 && (
              <>
                <h2 className="text-2xl font-heading font-bold mb-4">Related collections</h2>
                <ul className="list-disc pl-6 mb-8 space-y-1">
                  {related.map((c) => (
                    <li key={c.slug}>
                      <Link className="underline" href={`/collections/${c.slug}`}>{c.h1}</Link>
                    </li>
                  ))}
                </ul>
              </>
            )}
            {collection.relatedArticles.length > 0 && (
              <>
                <h2 className="text-2xl font-heading font-bold mb-4">Read next</h2>
                <ul className="list-disc pl-6 space-y-1">
                  {collection.relatedArticles.map((a) => (
                    <li key={a.href}>
                      <Link className="underline" href={a.href}>{a.title}</Link>
                    </li>
                  ))}
                </ul>
              </>
            )}
          </div>
        </section>
      )}
    </div>
  );
}

