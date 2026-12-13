import { Metadata } from 'next'
import { notFound } from 'next/navigation'
import Link from 'next/link'
import { ChevronRight, Layers, Users, Star, Music, Award, Quote, Trophy, Clock } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import PageHero from '@/components/layout/page-hero'
import { Breadcrumbs } from '@/components/layout/breadcrumbs'
import { WRAP } from '@/components/layout/section-head'
import { articleContent as labels, caseStudiesContent } from '@/lib/content/blog'
import { JsonLd } from '@/components/features/seo/JsonLd'
import { generateMetadata as buildMetadata } from '@/lib/seo/metadata'
import { createArticleSchema, createBreadcrumbSchema } from '@/lib/seo/structured-data'
import { getCaseStudyBySlug, formatDate, CATEGORY_COLORS, CATEGORY_LABELS, CASE_STUDIES } from '@/lib/blog/posts'

interface Props {
  params: Promise<{ school: string }>
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { school } = await params
  const study = getCaseStudyBySlug(school)
  if (!study) return {}
  return buildMetadata({
    title: study.title + ' | Bright Designs',
    description: study.description,
    keywords: study.tags as string[],
    path: study.href,
  })
}

export function generateStaticParams() {
  // Derived from CASE_STUDIES so adding one there cannot leave this list stale.
  return CASE_STUDIES.map((study) => ({ school: study.slug }))
}

// Content per school
function TravelersRestContent() {
  return (
    <div className="prose prose-lg max-w-none prose-headings:font-heading prose-headings:text-brand-midnight">
      <div className="flex flex-wrap gap-4 mb-8 not-prose">
        <Badge variant="secondary" className="text-sm">Travelers Rest, SC</Badge>
        <Badge className="text-sm">Program Coordination</Badge>
        <Badge className="text-sm bg-brand-midnight text-white">Music Design</Badge>
      </div>

      <h2>The Context</h2>
      <p>
        Travelers Rest High School (TR) had a passionate student base and dedicated staff, but they were stuck in a
        competitive plateau. Competing in South Carolina&apos;s AAA and AAAA classifications, the band was
        consistently finishing around 14th place at Upper State—just missing the cutoff for State Finals.
      </p>
      <p>
        The students were working hard, but the vehicle on the field wasn&apos;t rewarding their efforts. The show
        designs were often &quot;too safe&quot; to be competitive or &quot;too difficult&quot; to be clean.
      </p>

      <figure className="my-12 p-8 bg-muted rounded-xl not-prose">
        <Quote className="w-8 h-8 text-brand-midnight mb-4 opacity-50" aria-hidden="true" />
        <blockquote className="text-xl font-medium italic text-foreground/80 mb-4">
          &quot;We needed a change. We needed a design team that understood where we were and, more importantly, where
          we wanted to go. Bright Designs didn&apos;t just write us a show; they built us a ladder.&quot;
        </blockquote>
        <figcaption className="font-bold text-brand-midnight">– Harrison Thornton, Travelers Rest High School</figcaption>
      </figure>

      <h2>The Strategy: &quot;Maximize GE&quot;</h2>
      <p>
        To move up from 14th, the show itself had to change. We coordinated the program and wrote the music,
        working with TR&apos;s staff.
      </p>

      <h3>1. Program Coordination: The Vision</h3>
      <p>
        We worked to align every element of the production—music, visual, and props—under a single, cohesive vision.
        With a mid-sized ensemble, &quot;looking small&quot; costs points on the score sheets. We coordinated
        with the visual team to ensure:
      </p>
      <ul>
        <li><strong>Strategic Staging:</strong> Compressed staging to create visual density and integrate winds and guard.</li>
        <li><strong>Prop Integration:</strong> Using scenic elements to frame the field, focusing the audience&apos;s eye and making the band appear larger.</li>
      </ul>

      <h3>2. Music Design: &quot;Goldilocks&quot; Difficulty</h3>
      <p>
        Previous shows often exposed student weaknesses. We pivoted to writing <strong>achievable vocabulary</strong>.
        The wind book was designed to sound sophisticated and full, but lay comfortably in the students&apos; ranges.
        This allowed the students to play with confidence, volume, and great intonation—factors that immediately
        boosted Music Analysis scores.
      </p>

      <h3>3. Cohesive Conceptual Design</h3>
      <p>
        We moved away from abstract themes to clear, emotionally resonant concepts. Whether it was a darker, intense
        show or a lighthearted production, every musical and visual moment served a single, unified idea that judges
        could instantly grasp and reward.
      </p>

      <h2>The Outcome</h2>
      <p>
        In the first year of our partnership, Travelers Rest made State Finals, and they kept moving up from there.
      </p>
      <ul>
        <li><strong>State Finals:</strong> TR became a consistent State Medalist (Top 3), earning multiple caption awards for Visual Performance and General Effect.</li>
        <li><strong>Regional Success:</strong> The success translated to the national stage, with the band becoming a frequent <strong>BOA Regional Finalist</strong>, competing against some of the best programs in the Southeast.</li>
      </ul>
      <p>
        The culture of the program shifted too. The students now <em>expect</em> excellence because they
        know their show gives them the opportunity to achieve it.
      </p>
    </div>
  )
}

function DormanContent() {
  return (
    <div className="prose prose-lg max-w-none prose-headings:font-heading prose-headings:text-brand-midnight">
      <div className="flex flex-wrap gap-4 mb-8 not-prose">
        <Badge variant="secondary" className="text-sm">Roebuck, SC</Badge>
        <Badge className="text-sm">Program Coordination</Badge>
        <Badge className="text-sm bg-brand-midnight text-white">Music Design</Badge>
      </div>

      <h2>The Unique Challenge of &quot;Big&quot;</h2>
      <p>
        Dorman High School fields one of the largest ensembles in South Carolina, consistently marching over 200
        students. While size is an advantage for volume, it presents significant design hurdles:
      </p>
      <ul>
        <li><strong>Clarity:</strong> A 200-piece band can easily sound &quot;muddy&quot; or chaotic if the scoring is too dense.</li>
        <li><strong>Visual Readability:</strong> Moving that many bodies requires expert drill design to avoid clutter and ensure forms are readable from the press box.</li>
        <li><strong>Pacing:</strong> Managing the energy of a large group so they don&apos;t burn out by the opener&apos;s end.</li>
      </ul>

      <h2>The Solution: Layered Design</h2>
      <p>
        For Dorman, we coordinate the program and write the music. The idea behind both is clarity through
        layering.
      </p>

      <div className="grid md:grid-cols-2 gap-8 my-12 not-prose">
        <div className="bg-muted p-6 rounded-xl">
          <Layers className="w-8 h-8 text-brand-midnight mb-4" aria-hidden="true" />
          <h3 className="text-xl font-bold mb-2">Music Design: Orchestration</h3>
          <p className="text-muted-foreground text-base leading-relaxed">
            We scored the winds to ensure the melody always cuts through. By using &quot;pyramid balance&quot; in the
            writing itself, we ensure the low brass provides a massive, warm foundation without obscuring the woodwind
            flourishes.
          </p>
        </div>
        <div className="bg-muted p-6 rounded-xl">
          <Users className="w-8 h-8 text-brand-midnight mb-4" aria-hidden="true" />
          <h3 className="text-xl font-bold mb-2">Program Coordination: Visual Scope</h3>
          <p className="text-muted-foreground text-base leading-relaxed">
            Working with the drill writer, we coordinated a visual package that utilized the full field. We ensured
            large-scale forms allowed the sheer mass of the band to be a &quot;wow&quot; factor while using staging to
            hide transitions and maintain flow.
          </p>
        </div>
      </div>

      <h3>Balancing Accessibility and Achievement</h3>
      <p>
        With a band this size, ability levels vary wildly. We write &quot;tiered&quot; parts—Lead Trumpet parts that
        challenge the All-State players, supported by 2nd and 3rd parts that allow freshmen to contribute successfully.
        This ensures the <em>entire</em> ensemble sounds great, not just the top 10%.
      </p>

      <h2>The Outcome</h2>
      <p>
        Dorman continues to be a perennial <strong>State Finalist</strong> in SCBDA 5A. Judges regularly comment on
        the &quot;professionalism&quot; and &quot;maturity&quot; of the ensemble&apos;s sound, which is what
        writing for clarity and tone quality is for.
      </p>
    </div>
  )
}

function AlpharettaContent() {
  return (
    <div className="prose prose-lg max-w-none prose-headings:font-heading prose-headings:text-brand-midnight">
      <div className="flex flex-wrap gap-4 mb-8 not-prose">
        <Badge variant="secondary" className="text-sm">Alpharetta, GA</Badge>
        <Badge className="text-sm bg-brand-midnight text-white">Program Coordination</Badge>
        <Badge className="text-sm">Music Design</Badge>
      </div>

      <h2>The Competitive Landscape</h2>
      <p>
        Alpharetta High School competes in the Atlanta metro area—one of the most competitive marching band regions in
        the country. To stand out against the programs there, &quot;clean&quot; isn&apos;t enough. You need to
        be <strong>artistically sophisticated</strong>.
      </p>
      <p>
        The program needed a design vehicle that could showcase their high individual achievement while presenting a
        cohesive, intellectual, and emotional product that appealed to BOA (Bands of America) adjudication sheets.
      </p>

      <h2>The Solution: Custom Music</h2>
      <p>
        We coordinated the program and wrote custom music around the band&apos;s strengths.
      </p>

      <div className="my-10 space-y-6 not-prose">
        {[
          {
            Icon: Star,
            title: 'Feature Moments',
            body: "We identified their top soloists early in the process and wrote specific features (e.g., Flute & Clarinet duets, Trombone quartets) that allowed them to max out the \"Individual Music\" caption.",
          },
          {
            Icon: Music,
            title: 'Sonic Depth',
            body: "The arrangements utilized extended harmonies and varied textures. Instead of just \"loud,\" we explored the full dynamic range, with quiet, intimate moments that drew the audience in before the full ensemble came back in.",
          },
          {
            Icon: Award,
            title: 'Percussion Integration',
            body: "The percussion book wasn't an afterthought. It was woven into the wind score, providing rhythmic drive and color without overpowering the melodic lines.",
          },
        ].map(({ Icon, title, body }) => (
          <div key={title} className="flex gap-4 items-start">
            <div className="bg-brand-electric/20 p-3 rounded-full text-brand-midnight shrink-0">
              <Icon className="w-6 h-6" />
            </div>
            <div>
              <h3 className="text-xl font-bold mb-1">{title}</h3>
              <p className="text-muted-foreground text-base leading-relaxed">{body}</p>
            </div>
          </div>
        ))}
      </div>

      <h2>The Outcome</h2>
      <p>
        Alpharetta is a consistent <strong>BOA Regional Finalist</strong>, with judges singling out General Effect
        and Music Performance.
      </p>
    </div>
  )
}

const CONTENT_MAP: Record<string, () => React.JSX.Element> = {
  'travelers-rest': TravelersRestContent,
  dorman: DormanContent,
  alpharetta: AlpharettaContent,
}

export default async function CaseStudyPage({ params }: Props) {
  const { school } = await params
  const study = getCaseStudyBySlug(school)
  if (!study) notFound()

  // CASE_STUDIES and CONTENT_MAP are separate lists; a study without prose
  // should 404 rather than render `undefined` and throw a 500.
  const ContentComponent = CONTENT_MAP[school]
  if (!ContentComponent) notFound()

  const articleSchema = createArticleSchema({
    headline: study.title,
    description: study.description,
    author: study.author,
    datePublished: study.datePublished,
    dateModified: study.dateModified,
  })

  const breadcrumbSchema = createBreadcrumbSchema([
    { name: 'Home', url: '/' },
    { name: 'Blog', url: '/blog' },
    { name: 'Success Stories', url: '/blog/case-studies' },
    { name: study.school, url: study.href },
  ])

  return (
    <div className="min-h-screen bg-background">
      <JsonLd data={articleSchema} />
      <JsonLd data={breadcrumbSchema} />

      {/* Header */}
      <PageHero
        size="title"
        title={study.school}
        subtitle={study.excerpt}
        above={
          <>
            <Breadcrumbs
              items={[
                { label: 'Home', href: '/' },
                { label: 'Blog', href: '/blog' },
                { label: caseStudiesContent.hero.headline, href: '/blog/case-studies' },
                { label: study.school },
              ]}
            />
            <div className="mt-5 flex flex-wrap items-center gap-3">
              <span className={`text-xs font-semibold px-2.5 py-1 rounded-full ${CATEGORY_COLORS[study.category]}`}>
                {CATEGORY_LABELS[study.category]}
              </span>
              <Badge variant="secondary" className="text-xs flex items-center gap-1">
                <Trophy className="w-3 h-3 text-brand-electric" aria-hidden="true" /> {study.badge}
              </Badge>
              <span className="text-sm text-muted-foreground flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5" aria-hidden="true" /> {labels.minutes.replace('{n}', String(study.readingTime))}
              </span>
              <time className="text-sm text-muted-foreground" dateTime={study.datePublished}>
                {formatDate(study.datePublished)}
              </time>
            </div>
          </>
        }
      />

      {/* Article body */}
      <article className="pb-[88px] md:pb-[120px]">
        <div className={WRAP}>
          <div className="max-w-3xl border-t border-border pt-10">
            {/* Content */}
            <ContentComponent />

            {/* Back links */}
            <div className="mt-12 pt-8 border-t flex items-center justify-between">
              <Link href="/blog/case-studies" className="text-sm text-muted-foreground hover:text-foreground flex items-center gap-1.5 transition-colors">
                <ChevronRight className="w-4 h-4 rotate-180" aria-hidden="true" /> {labels.allCaseStudies.label}
              </Link>
              <Link href="/blog" className="text-sm text-muted-foreground hover:text-foreground flex items-center gap-1.5 transition-colors">
                <ChevronRight className="w-4 h-4 rotate-180" aria-hidden="true" /> {labels.backToBlog.label}
              </Link>
            </div>
          </div>
        </div>
      </article>
    </div>
  )
}
