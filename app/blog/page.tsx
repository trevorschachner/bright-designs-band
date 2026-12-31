import { Metadata } from "next"
import Link from "next/link"
import PageHero from "@/components/layout/page-hero"
import { H3, WRAP } from "@/components/layout/section-head"
import { blogContent as copy } from "@/lib/content/blog"
import { JsonLd } from "@/components/features/seo/JsonLd"
import { generateMetadata as buildMetadata } from "@/lib/seo/metadata"
import { BLOG_POSTS, CASE_STUDIES, formatDate } from "@/lib/blog/posts"
import { absoluteUrl, createBreadcrumbSchema } from "@/lib/seo/structured-data"

export const metadata: Metadata = buildMetadata({
  title: "Marching Band Design Articles and Case Studies | Bright Designs",
  description: copy.hero.body,
  keywords: [
    "marching band director blog",
    "marching band show design tips",
    "band director resources",
    "how to choose a marching band designer",
    "marching band case studies",
    "BOA marching band guide",
    "competitive marching band blog",
    "marching band success stories",
  ],
  path: "/blog",
})

const blogListSchema = {
  "@context": "https://schema.org",
  "@type": "Blog",
  name: "Bright Designs Blog",
  description: copy.hero.body,
  url: absoluteUrl("/blog"),
  publisher: {
    "@type": "Organization",
    name: "Bright Designs",
    url: absoluteUrl("/"),
    logo: {
      "@type": "ImageObject",
      url: absoluteUrl("/logos/brightdesignslogo-main.svg"),
    },
  },
  blogPost: [...BLOG_POSTS, ...CASE_STUDIES].map((post) => ({
    "@type": "BlogPosting",
    headline: post.title,
    description: post.description,
    url: absoluteUrl(post.href),
    datePublished: post.datePublished,
    dateModified: post.dateModified || post.datePublished,
    author: {
      "@type": "Organization",
      name: "Bright Designs",
    },
  })),
}

const breadcrumbSchema = createBreadcrumbSchema([
  { name: "Home", url: "/" },
  { name: "Blog", url: "/blog" },
])

// Guides are listed once; the case-study overview post is the same content as
// the case-study list below, so it is not repeated here.
const articles = BLOG_POSTS.filter((p) => p.category !== "case-study")

// Copy lives in lib/content/blog.ts; the posts in lib/blog/posts.ts.

function PostRow({
  title,
  href,
  date,
  excerpt,
  meta,
}: {
  title: string
  href: string
  date?: string
  excerpt: string
  meta?: string
}) {
  return (
    <li className="py-5 md:only:py-0">
      <Link
        href={href}
        className="group block rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        <h3 className="font-heading text-2xl font-semibold leading-snug group-hover:underline underline-offset-4">
          {title}
        </h3>
        <p className="mt-1 text-sm text-brand-midnight/80">
          {[meta, date && formatDate(date)].filter(Boolean).join(" · ")}
        </p>
        <p className="mt-2 max-w-[68ch] text-base text-brand-midnight/80">{excerpt}</p>
      </Link>
    </li>
  )
}

export default function BlogIndexPage() {
  return (
    <div className="bg-white text-brand-midnight">
      <JsonLd data={blogListSchema} />
      <JsonLd data={breadcrumbSchema} />

      <PageHero title={copy.hero.headline} subtitle={copy.hero.body} />

      <div className={`${WRAP} pb-[88px] md:pb-[120px]`}>
        <section
          aria-labelledby="articles-heading"
          className="rounded-lg bg-brand-lampshade p-6 md:grid md:grid-cols-[1fr_2fr] md:gap-12 md:p-10"
        >
          <h2 id="articles-heading" className={H3}>
            {copy.articles.heading}
          </h2>
          <ul className="divide-y divide-border">
            {articles.map((post) => (
              <PostRow
                key={post.slug}
                title={post.title}
                href={post.href}
                date={post.datePublished}
                meta={copy.articles.minutes.replace("{n}", String(post.readingTime))}
                excerpt={post.excerpt}
              />
            ))}
          </ul>
        </section>

        <section aria-labelledby="case-studies-heading" className="mt-14">
          <h2 id="case-studies-heading" className={H3}>
            {copy.caseStudies.heading}
          </h2>
          <ul className="mt-5 grid gap-x-10 divide-y border-t md:grid-cols-3 md:divide-y-0">
            {CASE_STUDIES.map((study) => (
              <PostRow
                key={study.slug}
                title={study.school}
                href={study.href}
                meta={`${study.location} · ${study.badge}`}
                excerpt={study.excerpt}
              />
            ))}
          </ul>
          <p className="mt-6">
            <Link
              href={copy.caseStudies.all.href}
              className="rounded-sm font-medium underline underline-offset-[3px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              {copy.caseStudies.all.label}
            </Link>
          </p>
        </section>
      </div>
    </div>
  )
}
