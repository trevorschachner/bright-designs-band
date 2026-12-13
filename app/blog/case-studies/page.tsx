import { Metadata } from 'next'
import Link from 'next/link'
import { ArrowRight, Trophy } from 'lucide-react'
import { Card, CardContent, CardFooter, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import PageHero from '@/components/layout/page-hero'
import { Breadcrumbs } from '@/components/layout/breadcrumbs'
import { WRAP } from '@/components/layout/section-head'
import { caseStudiesContent as copy } from '@/lib/content/blog'
import { JsonLd } from '@/components/features/seo/JsonLd'
import { generateMetadata as buildMetadata } from '@/lib/seo/metadata'
import { absoluteUrl, createBreadcrumbSchema } from '@/lib/seo/structured-data'
import { CASE_STUDIES } from '@/lib/blog/posts'

// Copy lives in lib/content/blog.ts; the case studies in lib/blog/posts.ts.

export const metadata: Metadata = buildMetadata({
  title: 'Success Stories: Marching Band Case Studies | Bright Designs',
  description:
    'See how our custom designs helped programs like Travelers Rest, Dorman, and Alpharetta achieve State Medalist and BOA Finalist status.',
  keywords: [
    'marching band case studies',
    'marching band success stories',
    'BOA finalist case study',
    'state medalist marching band',
    'South Carolina marching band design',
    'Georgia marching band design',
  ],
  path: '/blog/case-studies',
})

const breadcrumbSchema = createBreadcrumbSchema([
  { name: 'Home', url: '/' },
  { name: 'Blog', url: '/blog' },
  { name: 'Success Stories', url: '/blog/case-studies' },
])

const itemListSchema = {
  '@context': 'https://schema.org',
  '@type': 'ItemList',
  name: 'Marching Band Case Studies',
  description: 'Success stories from programs that partnered with Bright Designs',
  url: absoluteUrl('/blog/case-studies'),
  numberOfItems: CASE_STUDIES.length,
  itemListElement: CASE_STUDIES.map((study, index) => ({
    '@type': 'ListItem',
    position: index + 1,
    name: study.title,
    description: study.description,
    url: absoluteUrl(study.href),
  })),
}

export default function CaseStudiesIndexPage() {
  return (
    <div className="bg-white text-brand-midnight">
      <JsonLd data={breadcrumbSchema} />
      <JsonLd data={itemListSchema} />

      <PageHero
        title={copy.hero.headline}
        subtitle={copy.hero.body}
        above={
          <Breadcrumbs
            items={[{ label: 'Home', href: '/' }, { label: 'Blog', href: '/blog' }, { label: copy.hero.headline }]}
          />
        }
      />

      <div className={`${WRAP} pb-[88px] md:pb-[120px]`}>
        <ul aria-label={copy.listLabel} className="grid gap-6 border-t border-border pt-10 md:grid-cols-3 md:gap-8">
          {CASE_STUDIES.map((study) => (
            <li key={study.slug}>
              <Link href={study.href} className="group block h-full rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
                <Card className="h-full flex flex-col overflow-hidden hover:shadow-md transition-shadow">
                  <CardHeader>
                    <Badge variant="secondary" className="w-fit font-bold flex items-center gap-1 text-xs mb-2">
                      <Trophy className="w-3 h-3 text-brand-electric" aria-hidden="true" />
                      {study.badge}
                    </Badge>
                    <CardTitle className="leading-snug group-hover:underline underline-offset-4">
                      {study.school}
                    </CardTitle>
                    <CardDescription>{study.location}</CardDescription>
                  </CardHeader>
                  <CardContent className="flex-1">
                    <p className="text-muted-foreground text-base leading-relaxed">{study.excerpt}</p>
                  </CardContent>
                  <CardFooter>
                    <span className="text-foreground font-medium text-sm underline underline-offset-4 flex items-center gap-1.5">
                      {copy.readLabel} <ArrowRight className="w-4 h-4" aria-hidden="true" />
                    </span>
                  </CardFooter>
                </Card>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </div>
  )
}
