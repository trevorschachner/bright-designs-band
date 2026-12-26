import { Metadata } from 'next'
import Link from 'next/link'
import PageHero from '@/components/layout/page-hero'
import { JsonLd } from '@/components/features/seo/JsonLd'
import { generateMetadata as buildMetadata } from '@/lib/seo/metadata'
import {
  BLOG_POSTS,
  CASE_STUDIES,
  formatDate,
  type BlogPost,
} from '@/lib/blog/posts'
import { publishedArticles } from '@/lib/content/articles'
import { absoluteUrl, createBreadcrumbSchema } from '@/lib/seo/structured-data'

export const metadata: Metadata = buildMetadata({
  title: 'Blog & Resources for Marching Band Directors | Bright Designs',
  description:
    'Guides, case studies, and expert insights for competitive marching band directors. Learn how to choose a designer, what to look for in a show package, and see real results from bands we\'ve worked with.',
  keywords: [
    'marching band director blog',
    'marching band show design tips',
    'band director resources',
    'how to choose a marching band designer',
    'marching band case studies',
    'BOA marching band guide',
    'competitive marching band blog',
    'marching band success stories',
  ],
  path: '/blog',
})

/** Dated articles from content/articles, in the card shape the index renders. Drafts are not listed. */
const ARTICLE_POSTS: BlogPost[] = publishedArticles().map((article) => ({
  slug: article.slug,
  title: article.title,
  description: article.description,
  excerpt: article.description,
  author: article.author,
  datePublished: article.datePublished ?? '',
  dateModified: article.dateModified ?? undefined,
  category: 'guide',
  tags: [],
  readingTime: article.readingTime,
  href: article.href,
}))

const blogListSchema = {
  '@context': 'https://schema.org',
  '@type': 'Blog',
  name: 'Bright Designs Blog',
  description: 'Expert insights, guides, and success stories for competitive marching band directors.',
  url: absoluteUrl('/blog'),
  publisher: {
    '@type': 'Organization',
    name: 'Bright Designs',
    url: absoluteUrl('/'),
    logo: {
      '@type': 'ImageObject',
      url: absoluteUrl('/logos/brightdesignslogo-main.svg'),
    },
  },
  blogPost: [...ARTICLE_POSTS, ...BLOG_POSTS, ...CASE_STUDIES].map((post) => ({
    '@type': 'BlogPosting',
    headline: post.title,
    description: post.description,
    url: absoluteUrl(post.href),
    datePublished: post.datePublished,
    dateModified: post.dateModified || post.datePublished,
    author: {
      '@type': 'Organization',
      name: 'Bright Designs',
    },
  })),
}

const breadcrumbSchema = createBreadcrumbSchema([
  { name: 'Home', url: '/' },
  { name: 'Blog', url: '/blog' },
])

// Published articles from content/articles come first. Guides are listed once; the case-study overview post is the same content as
// the case-study list below, so it is not repeated here.
const articles = [...ARTICLE_POSTS, ...BLOG_POSTS.filter((p) => p.category !== 'case-study')]

function PostRow({ title, href, date, excerpt, meta }: { title: string; href: string; date?: string; excerpt: string; meta?: string }) {
  return (
    <li className="py-6">
      <Link href={href} className="group block">
        <h3 className="text-xl font-heading font-semibold text-foreground group-hover:underline underline-offset-4">
          {title}
        </h3>
        <p className="mt-1 text-sm text-muted-foreground">
          {[meta, date && formatDate(date)].filter(Boolean).join(' · ')}
        </p>
        <p className="mt-2 text-base leading-relaxed text-muted-foreground">{excerpt}</p>
      </Link>
    </li>
  )
}

export default function BlogIndexPage() {
  return (
    <div className="min-h-screen bg-background">
      <JsonLd data={blogListSchema} />
      <JsonLd data={breadcrumbSchema} />

      <PageHero
        title="The Blog"
        subtitle="What we've learned writing shows for band directors, and the bands we've written for."
      />

      <div className="plus-container py-12 sm:py-16">
        <div className="mx-auto max-w-3xl">
          <section aria-labelledby="articles-heading" className="mb-12">
            <h2 id="articles-heading" className="plus-h3 mb-2">Articles</h2>
            <ul className="divide-y border-y">
              {articles.map((post) => (
                <PostRow
                  key={post.slug}
                  title={post.title}
                  href={post.href}
                  date={post.datePublished}
                  meta={`${post.readingTime} min read`}
                  excerpt={post.excerpt}
                />
              ))}
            </ul>
          </section>

          <section aria-labelledby="case-studies-heading">
            <h2 id="case-studies-heading" className="plus-h3 mb-2">Case studies</h2>
            <ul className="divide-y border-y">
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
              <Link href="/blog/case-studies" className="text-foreground font-medium underline underline-offset-4">
                All case studies
              </Link>
            </p>
          </section>
        </div>
      </div>
    </div>
  )
}
