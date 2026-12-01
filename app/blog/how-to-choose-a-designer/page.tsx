import { Metadata } from 'next'
import Link from 'next/link'
import { Clock, ChevronRight } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { JsonLd } from '@/components/features/seo/JsonLd'
import { generateMetadata as buildMetadata } from '@/lib/seo/metadata'
import { createArticleSchema, createBreadcrumbSchema } from '@/lib/seo/structured-data'
import { getPostBySlug, formatDate, CATEGORY_COLORS, CATEGORY_LABELS } from '@/lib/blog/posts'

const post = getPostBySlug('how-to-choose-a-designer')!

export const metadata: Metadata = buildMetadata({
  title: post.title + ' | Bright Designs',
  description: post.description,
  keywords: post.tags as string[],
  path: post.href,
})

const articleSchema = createArticleSchema({
  headline: post.title,
  description: post.description,
  author: post.author,
  datePublished: post.datePublished,
  dateModified: post.dateModified,
})

const breadcrumbSchema = createBreadcrumbSchema([
  { name: 'Home', url: '/' },
  { name: 'Blog', url: '/blog' },
  { name: post.title, url: post.href },
])

export default function HowToChooseADesignerPage() {
  return (
    <div className="min-h-screen bg-background">
      <JsonLd data={articleSchema} />
      <JsonLd data={breadcrumbSchema} />

      {/* Article header */}
      <header className="plus-section pb-8 sm:pb-12 rounded-b-3xl">
        <div className="plus-container">
          {/* Breadcrumbs */}
          <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-sm text-muted-foreground mb-8">
            <Link href="/" className="hover:text-foreground transition-colors">Home</Link>
            <ChevronRight className="w-3.5 h-3.5" />
            <Link href="/blog" className="hover:text-foreground transition-colors">Blog</Link>
            <ChevronRight className="w-3.5 h-3.5" />
            <span className="text-foreground font-medium line-clamp-1">How to Choose a Designer</span>
          </nav>

          <div className="flex flex-wrap items-center gap-3 mb-6">
            <span className={`text-xs font-semibold px-2.5 py-1 rounded-full ${CATEGORY_COLORS[post.category]}`}>
              {CATEGORY_LABELS[post.category]}
            </span>
            <span className="text-sm text-muted-foreground flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5" /> {post.readingTime} min read
            </span>
            <time className="text-sm text-muted-foreground" dateTime={post.datePublished}>
              {formatDate(post.datePublished)}
            </time>
          </div>

          <h1 className="plus-h1 mb-4 max-w-3xl">How to Choose a Marching Band Show Designer</h1>
          <p className="plus-body-lg max-w-2xl">
            A guide for band directors: how to avoid ghosting, missed deadlines, and unplayable parts.
          </p>

          <div className="flex flex-wrap gap-2 mt-6">
            {post.tags.map((tag) => (
              <Badge key={tag} variant="outline" className="text-xs">{tag}</Badge>
            ))}
          </div>
        </div>
      </header>

      {/* Article body */}
      <article className="py-12 sm:py-16">
        <div className="plus-container">
          <div className="mx-auto max-w-[68ch]">
            <div className="prose prose-lg max-w-none prose-p:leading-relaxed prose-li:leading-relaxed mb-16">
              <p className="lead">
                Choosing a design team is one of the biggest decisions you make for your competitive season. The
                right team makes your students sound and look their best and makes your life easier; the wrong one
                costs you months of stress, wasted rehearsals, and lower scores.
              </p>

              <p>
                With hundreds of &quot;custom design&quot; sites popping up, here is what to look for, and what to
                avoid.
              </p>

              <p>
                The #1 complaint we hear from new clients isn&apos;t about bad music. It&apos;s about communication.
                Too many designers take a deposit and then disappear until August, then deliver PDF parts late in
                July.
              </p>

              <h2>1. Reliability is a skill</h2>
              <p>
                Does your designer reply to emails within 24 hours? Do they give you a production calendar? We
                run show design like a project, with dates, so you never have to chase us for a movement or a
                rewrite.
              </p>
              <ul>
                <li>
                  <strong>Ask for references:</strong> Don&apos;t just look at the portfolio. Ask to speak to a
                  director they worked with <em>last year</em>.
                </li>
                <li>
                  <strong>Check their timeline:</strong> If they can&apos;t give you a specific delivery date for
                  &quot;Movement 2 Percussion,&quot; run away.
                </li>
              </ul>

              <h2>2. &quot;Custom&quot; should mean custom</h2>
              <p>
                Many &quot;custom&quot; shows are recycled templates with a new title. A custom show starts with{' '}
                <em>your</em> instrumentation and <em>your</em> students&apos; ability levels.
              </p>
              <p>
                If a designer doesn&apos;t ask for your instrumentation list or what your soloists can do before
                writing a single note, they aren&apos;t writing for <em>your</em> band. They are writing for a MIDI
                file.
              </p>

              <h2>3. Ask about rewrites before you sign</h2>
              <p>
                Rewrites are the cost that blows up budgets. What happens if the woodwind feature is too hard? What
                if your drill writer needs 16 more counts in the ballad? Ask how changes are handled and what they
                cost before you sign.
              </p>
              <p>
                Most designers charge $100–$300 per hour for edits.{' '}
                <strong>We offer unlimited difficulty adjustments at no extra cost.</strong> If it doesn&apos;t work on
                the field, we fix it. Period.
              </p>

              <h2>4. Understanding the cost</h2>
              <p>
                Cheap design is expensive. Saving $500 on the front end often costs you hours of rehearsal time
                rewriting unplayable parts, or points on the sheets because the orchestration is muddy.
              </p>

              <h2>What you get with us</h2>
              <ul>
                <li>A reply within 24 hours, guaranteed.</li>
                <li>Free difficulty adjustments, forever.</li>
                <li>The complete parts package by June 1st.</li>
                <li>Music written for your instrumentation and your students&apos; ability levels.</li>
              </ul>
            </div>

            {/* CTA */}
            <div className="bg-brand-midnight text-white p-8 sm:p-10 rounded-2xl text-center">
              <h2 className="text-2xl font-bold mb-4 font-heading">Talk to us about your season</h2>
              <p className="mb-8 text-gray-300 max-w-md mx-auto">
                Tell us about your band and what you want your students to get out of the show.
              </p>
              <div className="flex flex-wrap justify-center gap-4">
                <Button size="lg" className="bg-brand-electric text-brand-midnight hover:bg-white" asChild>
                  <Link href="/contact">Contact us</Link>
                </Button>
                <Button size="lg" variant="outline" className="bg-transparent text-white border-white hover:bg-white/10 hover:text-white" asChild>
                  <Link href="/shows">Browse shows</Link>
                </Button>
              </div>
            </div>

            {/* Back to blog */}
            <div className="mt-12 pt-8 border-t">
              <Link href="/blog" className="text-sm text-muted-foreground hover:text-foreground flex items-center gap-1.5 transition-colors">
                <ChevronRight className="w-4 h-4 rotate-180" /> Back to Blog
              </Link>
            </div>
          </div>
        </div>
      </article>
    </div>
  )
}
