import { Metadata } from 'next'
import Link from 'next/link'
import { Clock, ChevronRight } from 'lucide-react'
import PageHero from '@/components/layout/page-hero'
import { Breadcrumbs } from '@/components/layout/breadcrumbs'
import { WRAP } from '@/components/layout/section-head'
import { articleContent as labels } from '@/lib/content/blog'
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
      <PageHero
        size="title"
        title={post.title}
        subtitle="A guide for band directors: how to avoid ghosting, missed deadlines, and unplayable parts."
        above={
          <>
            <Breadcrumbs
              items={[{ label: 'Home', href: '/' }, { label: 'Blog', href: '/blog' }, { label: 'How to Choose a Designer' }]}
            />
            <div className="mt-5 flex flex-wrap items-center gap-3">
              <span className={`text-xs font-semibold px-2.5 py-1 rounded-full ${CATEGORY_COLORS[post.category]}`}>
                {CATEGORY_LABELS[post.category]}
              </span>
              <span className="text-sm text-muted-foreground flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5" aria-hidden="true" /> {labels.minutes.replace('{n}', String(post.readingTime))}
              </span>
              <time className="text-sm text-muted-foreground" dateTime={post.datePublished}>
                {formatDate(post.datePublished)}
              </time>
            </div>
          </>
        }
      />

      {/* Article body */}
      <article className="pb-[88px] md:pb-[120px]">
        <div className={WRAP}>
          <div className="max-w-[68ch] border-t border-border pt-10">
            <div className="prose prose-lg max-w-none prose-p:leading-relaxed prose-li:leading-relaxed prose-headings:font-heading prose-headings:text-brand-midnight">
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
                Does your designer reply to your emails? Do they give you a production calendar? We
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
                Many designers charge by the hour for edits.{' '}
                <strong>We keep editing until the music works for your band.</strong>
              </p>

              <h2>4. Understanding the cost</h2>
              <p>
                Cheap design is expensive. Saving money on the front end often costs you hours of rehearsal time
                rewriting unplayable parts, or points on the sheets because the orchestration is muddy.
              </p>

              <h2>What you get with us</h2>
              <ul>
                <li>We answer messages quickly and stick to the dates we agree on.</li>
                <li>Edits until the music works for your band.</li>
                <li>Music before summer, drill before Labor Day.</li>
                <li>Music written for your instrumentation and your students&apos; ability levels.</li>
              </ul>
            </div>

            {/* Back to blog */}
            <div className="mt-12 pt-8 border-t">
              <Link href={labels.backToBlog.href} className="text-sm text-muted-foreground hover:text-foreground flex items-center gap-1.5 transition-colors">
                <ChevronRight className="w-4 h-4 rotate-180" aria-hidden="true" /> {labels.backToBlog.label}
              </Link>
            </div>
          </div>
        </div>
      </article>
    </div>
  )
}
