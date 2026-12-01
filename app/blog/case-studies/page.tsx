import { Metadata } from 'next'
import Link from 'next/link'
import { ArrowRight, ChevronRight, Trophy } from 'lucide-react'
import { Card, CardContent, CardFooter, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import PageHero from '@/components/layout/page-hero'
import { JsonLd } from '@/components/features/seo/JsonLd'
import { generateMetadata as buildMetadata } from '@/lib/seo/metadata'
import { absoluteUrl, createBreadcrumbSchema } from '@/lib/seo/structured-data'
import { CASE_STUDIES, getPostBySlug } from '@/lib/blog/posts'

const post = getPostBySlug('case-studies')!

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
    <div className="min-h-screen bg-background">
      <JsonLd data={breadcrumbSchema} />
      <JsonLd data={itemListSchema} />

      <PageHero
        title="Success Stories"
        subtitle="Three bands we've written for in South Carolina and Georgia: what they asked for, what we wrote, and how their seasons went."
      >
        {/* Breadcrumbs inside hero */}
        <nav aria-label="Breadcrumb" className="flex items-center justify-center gap-1.5 text-sm text-muted-foreground mt-4">
          <Link href="/" className="hover:text-foreground transition-colors">Home</Link>
          <ChevronRight className="w-3.5 h-3.5" />
          <Link href="/blog" className="hover:text-foreground transition-colors">Blog</Link>
          <ChevronRight className="w-3.5 h-3.5" />
          <span className="text-foreground font-medium">Success Stories</span>
        </nav>
      </PageHero>

      <div className="plus-container py-16 sm:py-20">
        {/* Case study cards */}
        <div className="grid md:grid-cols-3 gap-8 mb-20">
          {CASE_STUDIES.map((study) => (
            <Link key={study.slug} href={study.href} className="group h-full block">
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
                    Read the case study <ArrowRight className="w-4 h-4" aria-hidden="true" />
                  </span>
                </CardFooter>
              </Card>
            </Link>
          ))}
        </div>

        {/* CTA */}
        <div className="text-center border-t pt-16">
          <p className="text-muted-foreground mb-6 text-lg">Want to talk about your band&apos;s next show?</p>
          <Button size="lg" className="bg-brand-electric text-brand-midnight hover:bg-brand-electric/90" asChild>
            <Link href="/contact">Contact us</Link>
          </Button>
        </div>
      </div>
    </div>
  )
}
