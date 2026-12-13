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
import PageHero from "@/components/layout/page-hero";
import { Breadcrumbs } from "@/components/layout/breadcrumbs";
import { SectionRow, WRAP } from "@/components/layout/section-head";
import { collectionPageContent as copy } from "@/lib/content/collections-pages";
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
    <div className="bg-white text-brand-midnight">
      <JsonLd data={schemas} />
      {/* Hero: short, so the first row of shows starts on the first screen. */}
      <PageHero
        size="title"
        title={collection.h1}
        subtitle={lede}
        above={
          <Breadcrumbs
            items={[
              { label: "Shows", href: "/shows" },
              { label: "Collections", href: "/collections" },
              { label: collection.h1 },
            ]}
          />
        }
      >
        <Button className="w-full sm:w-auto" asChild>
          <Link href={contactHref(copy.ask.interest.replace("{collection}", collection.h1))}>{copy.ask.label}</Link>
        </Button>
        <Button variant="outline" className="w-full sm:w-auto" asChild>
          <Link href={copy.allShows.href}>{copy.allShows.label}</Link>
        </Button>
      </PageHero>

      <div className={`${WRAP} pb-[88px] md:pb-[120px]`}>
        {/* Show list */}
        <section aria-label={collection.h1} className="border-t border-border pb-12 pt-8 md:pb-16">
          <p className="mb-8 max-w-[76ch] text-[15px] text-muted-foreground">{copy.buying}</p>
          {shows.length > 0 ? (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-6 lg:grid-cols-3">
              {shows.map((show) => (
                <ShowCard key={show.id} item={show} />
              ))}
            </div>
          ) : (
            <div>
              <h2 className="font-heading text-xl font-bold">{copy.empty.heading}</h2>
              <p className="mt-2 text-base text-muted-foreground">{copy.empty.body}</p>
            </div>
          )}
        </section>

        {rest.sections.length > 0 && (
          <SectionRow id="about-h" heading={copy.about.heading}>
            <ProgramNotes notes={rest} className="max-w-[68ch]" />
          </SectionRow>
        )}

        {faq.length > 0 && (
          <SectionRow id="faq-h" heading={copy.faq.heading}>
            <div className="max-w-[68ch] space-y-6">
              {faq.map((item) => (
                <div key={item.question}>
                  <h3 className="font-heading text-lg font-semibold">{item.question}</h3>
                  <p className="mt-2 leading-relaxed text-muted-foreground">{item.answer}</p>
                </div>
              ))}
            </div>
          </SectionRow>
        )}

        {related.length > 0 && (
          <SectionRow id="related-h" heading={copy.related.heading}>
            <ul className="divide-y divide-border">
              {related.map((c) => (
                <li key={c.slug} className="py-3 first:pt-0 last:pb-0">
                  <Link className="font-medium underline underline-offset-[3px]" href={`/collections/${c.slug}`}>{c.h1}</Link>
                </li>
              ))}
            </ul>
          </SectionRow>
        )}

        {collection.relatedArticles.length > 0 && (
          <SectionRow id="read-next-h" heading={copy.readNext.heading}>
            <ul className="divide-y divide-border">
              {collection.relatedArticles.map((a) => (
                <li key={a.href} className="py-3 first:pt-0 last:pb-0">
                  <Link className="font-medium underline underline-offset-[3px]" href={a.href}>{a.title}</Link>
                </li>
              ))}
            </ul>
          </SectionRow>
        )}
      </div>
    </div>
  );
}

