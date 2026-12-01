import Link from "next/link";
import Image from "next/image";
import type { CollectionConfig } from "@/lib/collections";
import { publishedCollections } from "@/lib/services/collections";
import { getShowsByFilter } from "@/lib/services/shows";
import { showArt } from "@/lib/media/show-art";
import PageHero from "@/components/layout/page-hero";
import { Metadata } from "next";
import { generateMetadata as buildMetadata } from "@/lib/seo/metadata";

export const revalidate = 3600;

export const metadata: Metadata = buildMetadata({
  title: "Marching Band Show Collections - Curated Lists | Bright Designs",
  description: "Explore curated collections of marching band shows by style, difficulty, and ensemble size. Find the perfect show for your band's unique needs.",
  path: "/collections",
});

/**
 * The index's sections. Indoor winds is an activity, not a band size, so it
 * gets its own section even though lib/collections.ts files it under `size`.
 */
const INDOOR_WINDS = "indoor-winds-shows";
const SECTIONS: { heading: string; match: (c: CollectionConfig) => boolean }[] = [
  { heading: "By difficulty", match: (c) => c.group === "level" },
  { heading: "By band size", match: (c) => c.group === "size" && c.slug !== INDOOR_WINDS },
  { heading: "Indoor winds", match: (c) => c.slug === INDOOR_WINDS },
  { heading: "By theme", match: (c) => c.group === "theme" },
  { heading: "By season", match: (c) => c.group === "season" },
];

export default async function CollectionsIndexPage() {
  const published = await publishedCollections();
  // One cached read per collection (the same read its own page makes): the count and the first three covers.
  const previews = new Map(
    await Promise.all(
      published.map(async (c) => {
        const shows = await getShowsByFilter(c.filter);
        const art = shows
          .map((s) => ({ id: s.id, src: showArt(s) }))
          .filter((a): a is { id: number; src: string } => Boolean(a.src))
          .slice(0, 3);
        return [c.slug, { count: shows.length, art }] as const;
      })
    )
  );

  return (
    <div className="min-h-screen">
      <PageHero title="Show Collections" subtitle="Our shows grouped by grade, band size and theme." />

      <section className="py-12 sm:py-16 bg-background">
        <div className="container mx-auto px-4">
          <p className="max-w-3xl text-lg text-muted-foreground leading-relaxed mb-12">
            Collections are the quickest way into the catalog. Every show here is a complete marching band production we wrote for a real program, and every one is for sale as-is, as separate arrangements, or as the start of a partial custom show. Start with your band&apos;s grade level or size, or browse by theme if you already know the story you want to tell. Pricing is quoted per program; tell us which show you are looking at and we will send a quote within 24 hours.
          </p>
          {SECTIONS.map(({ heading, match }) => {
            const items = published.filter(match);
            if (items.length === 0) return null;
            return (
              <div key={heading} className="mb-12">
                <h2 className="text-2xl font-heading font-bold mb-6">{heading}</h2>
                <ul className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {items.map((collection) => {
                    const preview = previews.get(collection.slug);
                    return (
                      <li key={collection.slug}>
                        <Link
                          href={`/collections/${collection.slug}`}
                          className="group flex h-full flex-col overflow-hidden rounded-lg border bg-card shadow-sm transition-shadow hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                        >
                          {preview && preview.art.length > 0 && (
                            <div className="grid grid-cols-3 gap-px bg-border" aria-hidden="true">
                              {preview.art.map((a) => (
                                <div key={a.id} className="relative aspect-[4/3] bg-muted">
                                  <Image src={a.src} alt="" fill className="object-cover" sizes="(max-width: 768px) 33vw, 140px" />
                                </div>
                              ))}
                            </div>
                          )}
                          <div className="flex flex-1 flex-col p-5">
                            <h3 className="font-heading text-lg font-semibold leading-snug group-hover:underline underline-offset-4">
                              {collection.h1}
                            </h3>
                            <p className="mt-2 text-[0.9375rem] leading-6 text-muted-foreground">{collection.description}</p>
                            {preview && (
                              <p className="mt-auto pt-4 text-sm font-medium text-foreground tabular-nums">
                                {preview.count} {preview.count === 1 ? "show" : "shows"}
                              </p>
                            )}
                          </div>
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
