import Link from "next/link"
import Image from "next/image"
import type { CollectionConfig } from "@/lib/collections"
import { publishedCollections } from "@/lib/services/collections"
import { getCollectionCounts, getCollectionCovers } from "@/lib/services/shows"
import PageHero from "@/components/layout/page-hero"
import { H3, WRAP } from "@/components/layout/section-head"
import { collectionsIndexContent as copy } from "@/lib/content/collections-pages"
import { Metadata } from "next"
import { generateMetadata as buildMetadata } from "@/lib/seo/metadata"

export const revalidate = 3600

export const metadata: Metadata = buildMetadata({
  title: "Marching Band Shows by Grade, Band Size and Theme | Bright Designs",
  description:
    "Our marching band shows grouped by grade level, band size and theme: easy and grade 3 shows, shows for small bands, competitive shows, indoor winds and more.",
  path: "/collections",
})

// Copy lives in lib/content/collections-pages.ts.

const SECTIONS: { id: string; heading: string; match: (c: CollectionConfig) => boolean }[] = [
  { id: "level", heading: copy.sections.level, match: (c) => c.group === "level" },
  { id: "group", heading: copy.sections.group, match: (c) => c.group === "size" || c.group === "season" },
  { id: "theme", heading: copy.sections.theme, match: (c) => c.group === "theme" },
]

export default async function CollectionsIndexPage() {
  const published = await publishedCollections()
  // The count is the uncapped count that decides publishing; the covers are a three-row art-only read per collection.
  const counts = await getCollectionCounts()
  const previews = new Map(
    await Promise.all(
      published.map(
        async (c) => [c.slug, { count: counts[c.slug] ?? 0, art: await getCollectionCovers(c.filter) }] as const,
      ),
    ),
  )

  return (
    <div className="bg-white text-brand-midnight">
      <PageHero title={copy.hero.headline} subtitle={copy.hero.body} />

      <div className={`${WRAP} pb-[88px] md:pb-[120px]`}>
        {SECTIONS.map(({ id, heading, match }) => {
          const items = published.filter(match)
          if (items.length === 0) return null
          return (
            <section key={id} aria-labelledby={`collections-${id}`} className="border-t pb-12 pt-7">
              <h2 id={`collections-${id}`} className={`${H3} mb-6`}>
                {heading}
              </h2>
              <ul className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
                {items.map((collection) => {
                  const preview = previews.get(collection.slug)
                  return (
                    <li key={collection.slug}>
                      <Link
                        href={`/collections/${collection.slug}`}
                        className="group flex h-full flex-col overflow-hidden rounded-lg border bg-card shadow-sm transition-shadow hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                      >
                        {preview && preview.art.length > 0 && (
                          <div className="flex gap-px bg-border" aria-hidden="true">
                            {preview.art.map((a) => (
                              <div key={a.id} className="relative h-24 flex-1 bg-muted">
                                <Image
                                  src={a.art}
                                  alt=""
                                  fill
                                  className="object-cover"
                                  sizes="(max-width: 640px) 45vw, 190px"
                                />
                              </div>
                            ))}
                          </div>
                        )}
                        <div className="flex flex-1 flex-col p-5">
                          <h3 className="font-heading text-lg font-semibold leading-snug group-hover:underline underline-offset-4">
                            {collection.h1}
                          </h3>
                          <p className="mt-2 text-[0.9375rem] leading-6 text-muted-foreground">
                            {collection.description}
                          </p>
                          {preview && (
                            <p className="mt-auto pt-4 text-sm font-medium text-foreground tabular-nums">
                              {preview.count} {preview.count === 1 ? copy.count.one : copy.count.many}
                            </p>
                          )}
                        </div>
                      </Link>
                    </li>
                  )
                })}
              </ul>
            </section>
          )
        })}
      </div>
    </div>
  )
}
