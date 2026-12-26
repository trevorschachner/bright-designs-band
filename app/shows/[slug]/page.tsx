import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  Breadcrumb,
  BreadcrumbList,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbSeparator,
  BreadcrumbPage,
} from '@/components/ui/breadcrumb'
import { Clock, ListMusic, School } from 'lucide-react'
import { PlayQueueButton, type AudioTrack } from '@/components/features/audio-player'
import { YouTubeFacade } from '@/components/features/youtube-facade'
import Link from 'next/link'
import Image from 'next/image'
import { CheckAvailabilityModal } from '@/components/forms/check-availability-modal'
import { getShowBySlug, getShowArrangements, getPublicShowFiles, getAllShowSlugs, getSlugRedirect, getRelatedShows, type ShowDifficulty } from '@/lib/services/shows'
import { getPublicPiecesByArrangementIds } from '@/lib/services/pieces'
import { getPerusalScoreKinds } from '@/lib/services/arrangements'
import { showArt } from '@/lib/media/show-art'
import { ShowParts, type ShowPart } from './show-parts'
import { UseWholeShowButton } from '@/components/features/build/UseWholeShowButton'
import { ARRANGEMENT_SCENES, type ArrangementScene } from '@/lib/validation/enums'
import { WhatIsIncluded } from '@/components/features/what-is-included'
import { ResaleCallout } from '@/components/features/resale-callout'
import { showContactHref } from '@/lib/contact-link'
import { durationLabel, ensembleLabel, gradeLabel, showCredits } from '@/lib/display'
import type { Metadata } from 'next'
import { generateMetadata as buildMetadata } from '@/lib/seo/metadata'
import { showTitle } from '@/lib/seo/titles'
import { JsonLd } from '@/components/features/seo/JsonLd'
import { createMusicCompositionSchema, createBreadcrumbSchema, createVideoObjectSchema, showUploadDate } from '@/lib/seo/structured-data'
import { isoDuration } from '@/lib/seo/duration'
import { publishedCollectionsForShow } from '@/lib/services/collections'
import { ShowCard } from '@/components/features/shows/ShowCard'
import { notFound, permanentRedirect } from 'next/navigation'
import { normaliseSlug } from '@/lib/slug'
import { cache } from 'react'
import { getPublicSiteUrl } from '@/lib/env'
import { displayTagName } from '@/lib/tags'

const isScene = (value: string | null): value is ArrangementScene =>
  value !== null && (ARRANGEMENT_SCENES as readonly string[]).includes(value)

export const revalidate = 3600;

/**
 * One show lookup per request: generateMetadata and the page both call this,
 * and React's request cache dedupes them in front of the cached service read.
 */
const getShow = cache((slug: string) => getShowBySlug(slug))

/** Meta descriptions stop at 155 characters, cut at a word boundary. */
function trimDescription(text: string, max = 155): string {
  const flat = text.replace(/\s+/g, ' ').trim()
  if (flat.length <= max) return flat
  const cut = flat.slice(0, max)
  const at = cut.lastIndexOf(' ')
  return (at > 0 ? cut.slice(0, at) : cut).replace(/[\s,;:.-]+$/, '')
}



export async function generateStaticParams() {
  // Prerendering is an optimisation: a show missing here renders on first
  // request, so a database failure at build degrades to that, not a failed build.
  try {
    return (await getAllShowSlugs()).map(slug => ({ slug }))
  } catch {
    return []
  }
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params
  try {
    // Same per-request lookup as the page body, so this costs no extra query.
    const showResult = await getShow(slug)
    const showRow = showResult?.show
    const tags = showResult?.showsToTags || []

    if (!showRow) {
      return buildMetadata({
        title: 'Show not found | Bright Designs',
        description: 'The requested show could not be found.',
        noindex: true,
      })
    }

    const baseUrl = getPublicSiteUrl()
    const canonicalSlug = showRow.slug || slug
    
    // Generate keywords from tags
    const tagKeywords = tags.map((t: any) => t.tag.name)
    const defaultKeywords = [
      "marching band show", 
      "competitive marching band", 
      "custom drill design", 
      "marching band arrangements",
      showRow.title
    ]
    
    return buildMetadata({
      title: showTitle({ title: showRow.title, difficulty: showRow.difficulty, year: showRow.year }),
      description: trimDescription(
        showRow.description || 'Marching band show from Bright Designs.'
      ),
      // No ogImage: opengraph-image.tsx renders a 1200x630 PNG card (show art
      // + title + logo), which unfurls more reliably than raw WebP art.
      canonical: `${baseUrl}/shows/${canonicalSlug}`,
      keywords: [...defaultKeywords, ...tagKeywords]
    })
  } catch (error) {
    console.error('Failed to generate metadata for show slug:', slug, error)
    return buildMetadata({
      title: 'Show not found | Bright Designs',
      description: 'The requested show could not be found.',
      noindex: true,
    })
  }
}

export default async function ShowDetailBySlugPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const showResult = await getShow(slug)

  if (!showResult) {
    // Miss order (permanentRedirect is a 308; each step runs only if the
    // previous one found nothing):
    //   1. exact slug (getShow, above)
    //   2. slug_redirects: a show whose slug was changed in the admin; send
    //      the old URL to its current slug (getSlugRedirect)
    //   3. normalised form: old links in another case or with underscores
    //      (no query; that URL does its own exact lookup, then step 2)
    //   4. notFound()
    // proxy.ts handles numeric /shows/<id> links before they reach the page.
    const renamedTo = await getSlugRedirect(slug)
    if (renamedTo) permanentRedirect(`/shows/${renamedTo}`)
    const canonical = normaliseSlug(slug.replace(/_/g, '-'))
    if (canonical && canonical !== slug) permanentRedirect(`/shows/${canonical}`)
    notFound()
  }

  const { show: showRow, showsToTags } = showResult

  if (!showRow?.id) {
    notFound()
  }

  const showId = showRow.id as number
  const creditRows = showCredits(showRow)

  const show = {
    id: showRow.id,
    slug: showRow.slug as string,
    title: showRow.title as string,
    description: showRow.description as string | null,
    year: showRow.year as number | null,
    difficulty: showRow.difficulty as string | null,
    duration: showRow.duration as string | null,
    thumbnailUrl: showRow.thumbnailUrl ?? null,
    graphicUrl: showRow.graphicUrl ?? null,
    createdAt: showRow.createdAt,
  }

  const displayDifficulty = (() => {
    const value = String(show.difficulty || '').toLowerCase()
    if (value === '1_2') return 'Beginner'
    if (value === '3_4') return 'Intermediate'
    if (value === '5_plus' || value === '5+') { return 'Advanced' }
    return String(show.difficulty || '')
  })()

  // Everything below keys off the show id: the arrangements (then their
  // source pieces) and the show's own files load in parallel.
  const [[arrangements, piecesByArrangement, scoreKinds], showFiles] = await Promise.all([
    getShowArrangements(showId).then(async (rows) => {
      const ids = rows.map((a) => a.id)
      return [rows, ...(await Promise.all([getPublicPiecesByArrangementIds(ids), getPerusalScoreKinds(ids)]))] as const
    }),
    getPublicShowFiles(showId),
  ])
  const showImageFile = showFiles.find((f) => f.fileType === 'image' && f.isPublic) ?? null

  // Determine display image: graphicUrl > thumbnailUrl > show image file > null
  const displayImageUrl = showArt({ ...show, imageUrl: showImageFile?.url })

  // Each part once, for the track list and the header's play button.
  const parts: ShowPart[] = arrangements.map((a, index) => {
    const title = a.title || `${show.title}, part ${index + 1}`
    // The scene is left out when the title already says it ("… (Opener)").
    const scene = a.scene && !title.toLowerCase().includes(String(a.scene).toLowerCase()) ? String(a.scene) : null
    const meta = [
      scene,
      gradeLabel(a.grade),
      a.durationSeconds ? durationLabel(a.durationSeconds) : null,
      ensembleLabel(a.ensembleSize),
      // Only when it differs from the show's year, which the header shows.
      a.year && a.year !== show.year ? String(a.year) : null,
    ].filter(Boolean).join(' · ')
    const credits = [
      a.composer ? `Composer: ${a.composer}` : null,
      a.arranger ? `Winds: ${a.arranger}` : null,
      a.percussionArranger ? `Percussion: ${a.percussionArranger}` : null,
    ].filter(Boolean).join(' · ') || null
    const track: AudioTrack | null = a.audioUrl
      ? {
          id: String(a.id),
          title,
          url: a.audioUrl,
          duration: a.durationSeconds ? durationLabel(a.durationSeconds) : undefined,
          imageUrl: displayImageUrl || undefined,
        }
      : null
    return {
      id: a.id,
      slug: a.slug,
      title,
      composer: a.composer,
      meta,
      credits,
      description: a.description || null,
      pieces: piecesByArrangement[a.id] ?? [],
      track,
      perusalScore: scoreKinds[a.id],
      build: {
        id: a.id,
        slug: a.slug,
        title,
        scene: isScene(a.scene) ? a.scene : null,
        durationSeconds: a.durationSeconds,
        composer: a.composer,
        audioUrl: a.audioUrl,
        showId: show.id,
        showTitle: show.title,
        showSlug: show.slug,
      },
    }
  })
  const tracks = parts.flatMap((p) => (p.track ? [p.track] : []))
  const partsLabel = `${arrangements.length} ${arrangements.length === 1 ? 'arrangement' : 'arrangements'}`

  const showPath = `/shows/${show.slug}`

  const breadcrumbSchema = createBreadcrumbSchema([
    { name: 'Home', url: '/' },
    { name: 'Shows', url: '/shows' },
    { name: show.title, url: showPath },
  ])

  // No Product schema: Google requires an Offer.price for one, and pricing is
  // quoted per program, never published.
  // The source pieces the arrangement cards already loaded, in show order.
  const compositionSchema = createMusicCompositionSchema({
    name: show.title,
    description: show.description,
    url: showPath,
    year: show.year,
    duration: isoDuration(show.duration),
    educationalLevel: displayDifficulty || null,
    inStock: true,
    pieces: arrangements.flatMap((a) => piecesByArrangement[a.id] ?? []),
  })

  const tagNames = (showsToTags ?? []).map((r) => r.tag.name)
  const collectionLinks = await publishedCollectionsForShow({ difficulty: displayDifficulty || null, year: show.year ?? null, tagNames })
  const related = await getRelatedShows(showId, (displayDifficulty || null) as ShowDifficulty | null, tagNames)

  // Null without a YouTube URL (or one no video id can be read from).
  const videoObjectSchema = createVideoObjectSchema({
    name: show.title,
    description: show.description,
    youtubeUrl: showRow.youtubeUrl,
    uploadDate: showUploadDate(show.createdAt, show.year),
  })

  const schemas = [
    breadcrumbSchema,
    compositionSchema,
    ...(videoObjectSchema ? [videoObjectSchema] : []),
  ]

  return (
    <div className="min-h-screen bg-background">
      <div className="container mx-auto px-4 py-8">
        {/* Breadcrumb Navigation */}
        <Breadcrumb className="mb-6">
          <BreadcrumbList>
            <BreadcrumbItem>
              <BreadcrumbLink asChild>
                <Link href="/">Home</Link>
              </BreadcrumbLink>
            </BreadcrumbItem>
            <BreadcrumbSeparator />
            <BreadcrumbItem>
              <BreadcrumbLink asChild>
                <Link href="/shows">Shows</Link>
              </BreadcrumbLink>
            </BreadcrumbItem>
            <BreadcrumbSeparator />
            <BreadcrumbItem>
              <BreadcrumbPage>{show.title}</BreadcrumbPage>
            </BreadcrumbItem>
          </BreadcrumbList>
        </Breadcrumb>

        {/* Show Header */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 lg:gap-8 mb-12">
          <div className="relative bg-muted rounded-lg overflow-hidden aspect-video">
            {displayImageUrl ? (
              <Image
                src={displayImageUrl}
                alt={show.title}
                fill
                className="object-cover"
                priority
                fetchPriority="high"
                sizes="(max-width: 1024px) 100vw, 50vw"
              />
            ) : (
              <div className="h-full flex items-center justify-center text-center px-8">
                <p className="text-3xl font-heading font-bold text-foreground">{show.title}</p>
              </div>
            )}
          </div>

          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2 mb-3">
              {show.year && <Badge variant="outline" className="text-sm">{show.year}</Badge>}
              {displayDifficulty && <Badge variant="secondary" className="text-sm">{displayDifficulty}</Badge>}
            </div>

            <h1 className="text-3xl sm:text-4xl font-heading font-bold mb-4 text-foreground">{show.title}</h1>
            {show.description && (
              <p className="text-base sm:text-lg text-muted-foreground mb-6 max-w-prose">{show.description}</p>
            )}

            <div className="flex flex-col sm:flex-row flex-wrap gap-3 mb-6">
              {tracks.length > 0 && (
                <PlayQueueButton
                  tracks={tracks}
                  showTitle={show.title}
                  label={show.duration ? `Play full show · ${show.duration}` : 'Play full show'}
                  className="w-full sm:w-auto"
                />
              )}
              <UseWholeShowButton
                show={{ id: show.id, title: show.title }}
                parts={parts.flatMap((part) => (part.build ? [part.build] : []))}
                source="show-page"
                className="h-11 w-full px-8 sm:w-auto"
              />
              <CheckAvailabilityModal
                showTitle={show.title}
                triggerButton={
                  tracks.length > 0 ? (
                    <Button size="lg" variant="outline" className="w-full sm:w-auto">Ask about this show</Button>
                  ) : undefined
                }
              />
            </div>

            <ul className="space-y-2 mb-4 text-sm text-foreground">
              {show.duration && tracks.length === 0 && (
                <li className="flex items-center gap-2">
                  <Clock className="w-4 h-4 shrink-0 text-muted-foreground" aria-hidden="true" />
                  {show.duration}
                </li>
              )}
              {arrangements.length > 0 && (
                <li className="flex items-center gap-2">
                  <ListMusic className="w-4 h-4 shrink-0 text-muted-foreground" aria-hidden="true" />
                  {partsLabel}
                </li>
              )}
              {showRow.commissioned && (
                <li className="flex items-center gap-2">
                  <School className="w-4 h-4 shrink-0 text-muted-foreground" aria-hidden="true" />
                  Written for {showRow.commissioned}{show.year ? `, ${show.year}` : ''}
                </li>
              )}
            </ul>

            {creditRows.length > 0 && (
              <dl className="space-y-1 mb-4 text-sm">
                {creditRows.map(({ label, value }) => (
                  <div key={label} className="flex flex-wrap gap-x-1">
                    <dt className="text-muted-foreground">{label}:</dt>
                    <dd className="text-foreground">{value}</dd>
                  </div>
                ))}
              </dl>
            )}

            {showsToTags && showsToTags.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {showsToTags.map((relation: any) => (
                  <Badge key={relation.tag.id} variant="outline" className="text-xs">
                    {displayTagName(relation.tag.name)}
                  </Badge>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Parts and video on the left; What's Included beside them on desktop, last on mobile. */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-x-10 gap-y-8 mb-12">
          <section className="min-w-0 lg:col-span-2" id="listen" aria-labelledby="parts-heading">
            <h2 id="parts-heading" className="text-2xl sm:text-3xl font-heading font-bold text-foreground mb-4">Show Arrangements</h2>
            {parts.length > 0 ? (
              <ShowParts parts={parts} showTitle={show.title} />
            ) : (
              <p className="text-muted-foreground">
                The individual parts aren&apos;t posted here yet.{' '}
                <Link href={showContactHref(show.title)} className="text-foreground underline underline-offset-4">
                  Ask about this show
                </Link>{' '}
                and we&apos;ll tell you what&apos;s in it.
              </p>
            )}
          </section>
          <div className="min-w-0 order-last lg:order-none lg:col-start-3 lg:row-start-1 lg:row-span-2">
            <WhatIsIncluded />
          </div>
          {/* The performance video. Shown whenever a VideoObject is emitted: the
              same youtubeUrl drives both, and both render nothing without an id. */}
          {videoObjectSchema && (
            <section className="min-w-0 lg:col-span-2" aria-labelledby="watch-heading">
              <h2 id="watch-heading" className="text-2xl font-heading font-bold text-foreground mb-4">
                Watch the Performance
              </h2>
              <YouTubeFacade youtubeUrl={showRow.youtubeUrl} title={`${show.title} performance`} />
            </section>
          )}
        </div>

        <ResaleCallout kind="show" title={show.title} />

        {(collectionLinks.length > 0 || related.length > 0) && (
          <section aria-labelledby="more-heading" className="mt-12">
            <h2 id="more-heading" className="text-2xl font-heading font-bold text-foreground mb-4">More shows like {show.title}</h2>
            {collectionLinks.length > 0 && (
              <p className="text-muted-foreground mb-4">
                Browse{' '}
                {collectionLinks.map((c, i) => (
                  <span key={c.slug}>
                    {i > 0 && ', '}
                    <Link className="underline" href={`/collections/${c.slug}`}>{c.h1.toLowerCase()}</Link>
                  </span>
                ))}
                .
              </p>
            )}
            {related.length > 0 && (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {related.map((s) => <ShowCard key={s.id} item={s} />)}
              </div>
            )}
          </section>
        )}
      </div>

      <JsonLd data={schemas} />
    </div>
  )
}


