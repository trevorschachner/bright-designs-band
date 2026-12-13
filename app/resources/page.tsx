import { Metadata } from "next"
import { canonicalFor } from "@/lib/seo/metadata"
import PageHero from "@/components/layout/page-hero"
import { SectionRow, WRAP } from "@/components/layout/section-head"
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from "@/components/ui/card"
import { GuideDownloadDialog } from "@/components/features/resources/GuideDownloadDialog"
import { Download } from "lucide-react"
import { Button } from "@/components/ui/button"
import Link from "next/link"
import Image from "next/image"
import { getActiveResources } from "@/lib/services/resources"
import { resourcesContent as copy } from "@/lib/content/blog"

export const metadata: Metadata = {
  title: "Marching Band Director Resources - Free Guides & Tools | Bright Designs",
  description: "Free resources, guides, and tools for marching band directors and educators. Show design tips, arrangement guides, competition prep, and more.",
  keywords: "marching band director resources, marching band show design guide, band director tools, competitive marching band tips, BOA preparation, marching band arrangements guide",
  alternates: { canonical: canonicalFor("/resources") },
}

// Copy lives in lib/content/blog.ts.

// Use revalidation instead of force-dynamic for better performance
export const revalidate = 3600;

export default async function ResourcesPage() {
  const resourcesList = await getActiveResources();
  const { hero, articles, downloads } = copy

  return (
    <div className="bg-white text-brand-midnight">
      <PageHero title={hero.headline} subtitle={hero.body} />

      <div className={`${WRAP} pb-[88px] md:pb-[120px]`}>
        <SectionRow id="articles-h" heading={articles.heading}>
          <ul className="divide-y divide-border">
            {articles.items.map((post) => (
              <li key={post.href} className="py-5 first:pt-0 last:pb-0">
                <Link href={post.href} className="group block rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
                  <h3 className="font-heading text-xl font-semibold leading-snug group-hover:underline underline-offset-4">
                    {post.title}
                  </h3>
                  <p className="mt-2 max-w-[68ch] text-base text-muted-foreground">{post.description}</p>
                  <span className="mt-2 inline-block text-base font-medium underline underline-offset-[3px]">{articles.readLabel}</span>
                </Link>
              </li>
            ))}
          </ul>
        </SectionRow>

        <SectionRow id="downloads-h" heading={downloads.heading}>
          {resourcesList.length > 0 ? (
            <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
              {resourcesList.map((resource: any) => (
                <Card key={resource.id} className="flex h-full flex-col">
                  {resource.imageUrl && (
                    <div className="relative h-48 overflow-hidden border-b bg-muted">
                      <Image src={resource.imageUrl} alt="" fill className="object-cover" />
                    </div>
                  )}
                  <CardHeader>
                    <CardTitle className="line-clamp-2">{resource.title}</CardTitle>
                    <CardDescription className="line-clamp-3">{resource.description}</CardDescription>
                  </CardHeader>
                  <CardContent className="flex-1" />
                  <CardFooter>
                    {resource.requiresContactForm ? (
                      <GuideDownloadDialog resourceId={resource.id} resourceTitle={resource.title} />
                    ) : (
                      <Button className="w-full" asChild>
                        <a href={resource.fileUrl} target="_blank" rel="noopener noreferrer">
                          <Download className="mr-2 h-4 w-4" aria-hidden="true" />
                          {downloads.downloadLabel}
                        </a>
                      </Button>
                    )}
                  </CardFooter>
                </Card>
              ))}
            </div>
          ) : (
            <p className="text-base text-muted-foreground">{downloads.empty}</p>
          )}
        </SectionRow>
      </div>
    </div>
  )
}
