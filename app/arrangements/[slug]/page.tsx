import { Download, Clock, Music2, FileText, Users, Music } from "lucide-react"
import Image from "next/image"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent } from "@/components/ui/card"
import { 
  Breadcrumb,
  BreadcrumbList,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbSeparator,
  BreadcrumbPage,
} from "@/components/ui/breadcrumb"
import Link from "next/link"
import { AudioPlayerComponent, PlayQueueButton } from "@/components/features/audio-player"
import { getArrangementBySlug, getArrangementSlugById, getPerusalScoreKinds } from "@/lib/services/arrangements"
import { SourcePieces } from '@/components/features/source-pieces'
import type { Metadata } from 'next'
import { notFound, permanentRedirect } from 'next/navigation'
import { cache } from 'react'
import { generateMetadata as buildMetadata } from '@/lib/seo/metadata'
import { isIndexableArrangement } from '@/lib/seo/indexable'
import { arrangementTitle } from '@/lib/seo/titles'
import { JsonLd } from '@/components/features/seo/JsonLd'
import { ResaleCallout } from '@/components/features/resale-callout'
import { AddToShowButton } from '@/components/features/build/AddToShowButton'
import { PerusalScoreButton } from '@/components/features/scores/PerusalScoreButton'
import { ARRANGEMENT_SCENES, type ArrangementScene } from '@/lib/validation/enums'
import { ShowParts, type ShowPart } from '@/app/shows/[slug]/show-parts'
import { getShowArrangements } from '@/lib/services/shows'
import { arrangementContactHref, contactHref } from '@/lib/contact-link'
import { createMusicCompositionSchema, createBreadcrumbSchema } from '@/lib/seo/structured-data'
import { durationLabel, ensembleLabel, gradeLabel } from '@/lib/display';
import { showArt } from '@/lib/media/show-art';
import { mediaProxyUrl } from '@/lib/media/public-url';

// Rendered on first request, then cached and revalidated hourly; writes
// expire it through invalidateArrangement (lib/services/invalidate.ts).
export const revalidate = 3600

/** No prebuild: an empty list opts the route into on-demand ISR. */
export function generateStaticParams() {
  return []
}

/** One lookup per request, shared by generateMetadata and the page. */
const getArrangement = cache((slug: string) => getArrangementBySlug(slug))

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params
  // A numeric id is redirected by the page; it has no metadata of its own.
  const arr = /^\d+$/.test(slug) ? null : await getArrangement(slug)

  if (!arr) {
    return buildMetadata({
      title: 'Arrangement Not Found',
      noindex: true
    })
  }

  // A null composer is left out rather than printed as "null".
  const byComposer = arr.composer ? ` by ${arr.composer}` : ''
  return buildMetadata({
    title: arrangementTitle({ title: arr.title, composer: arr.composer }),
    description: arr.description || `Custom arrangement of ${arr.title}${byComposer}. Professional marching band music design.`,
    path: `/arrangements/${arr.slug}`,
    noindex: !isIndexableArrangement(arr.description),
    // OG Image is automatically handled by opengraph-image.tsx
  })
}

export default async function ArrangementDetailPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;

  // Numeric ids are the old URLs: 308 to the slug, 404 when no such id.
  if (/^\d+$/.test(slug)) {
    const real = await getArrangementSlugById(Number(slug));
    if (real) permanentRedirect(`/arrangements/${real}`);
    notFound();
  }

  const arr = await getArrangement(slug);

  if (!arr) {
    notFound();
  }

  const parentShow = arr.show;
  const files = arr.files;

  // Structured data. The breadcrumb mirrors the visible one: through the
  // parent show when there is one, else through /arrangements.
  const arrangementPath = `/arrangements/${arr.slug}`
  const breadcrumbSchema = createBreadcrumbSchema(
    parentShow
      ? [
          { name: 'Home', url: '/' },
          { name: 'Shows', url: '/shows' },
          { name: parentShow.title, url: `/shows/${parentShow.slug}` },
          { name: arr.title, url: arrangementPath },
        ]
      : [
          { name: 'Home', url: '/' },
          { name: 'Arrangements', url: '/arrangements' },
          { name: arr.title, url: arrangementPath },
        ]
  )

  const compositionSchema = createMusicCompositionSchema({
    name: arr.title,
    description: arr.description,
    url: arrangementPath,
    composer: arr.composer,
    year: arr.year,
    pieces: arr.pieces,
    partOf: parentShow ? { name: parentShow.title, url: `/shows/${parentShow.slug}` } : null,
  })

  const audio = files.find((f) => f.fileType === 'audio');
  const arrangementImage = files.find((f) => f.fileType === 'image');

  // The arrangement's own image, then its show's art.
  const showImage = showArt(parentShow);
  const displayImage = arrangementImage?.url || showImage;

  const displayGrade = gradeLabel(arr.grade);
  const displayEnsembleSize = ensembleLabel(arr.ensembleSize);
  const audioUrl = audio?.url ? mediaProxyUrl(audio.url) : null;
  const credits = [
    arr.arranger ? `Arranged by ${arr.arranger}` : null,
    arr.percussionArranger ? `percussion by ${arr.percussionArranger}` : null,
  ].filter(Boolean).join(', ');
  const track = audioUrl
    ? {
        id: String(arr.id),
        title: arr.title || 'Full Arrangement',
        duration: arr.durationSeconds ? durationLabel(arr.durationSeconds) : '',
        // Credits, not the description: the description is already in the header.
        description: credits || undefined,
        url: audioUrl,
        imageUrl: showImage ?? undefined,
      }
    : null;

  // The other parts of the show, so a director can hear them without leaving.
  const showParts = parentShow ? await getShowArrangements(parentShow.id) : []
  // Asked for all the show's parts at once: a combined score is on several.
  const scoreKinds = await getPerusalScoreKinds(showParts.length > 0 ? showParts.map((a) => a.id) : [arr.id])
  const siblings: ShowPart[] = showParts.map((a) => ({
    id: a.id,
    slug: a.slug,
    title: a.title,
    composer: a.composer,
    meta: [a.scene, a.durationSeconds ? durationLabel(a.durationSeconds) : null].filter(Boolean).join(' · '),
    credits: null,
    description: null,
    pieces: [],
    track: a.audioUrl
      ? { id: String(a.id), title: a.title, url: a.audioUrl, imageUrl: showImage ?? undefined }
      : null,
  }));

  return (
    <div className="min-h-screen bg-background">
      <JsonLd data={[breadcrumbSchema, compositionSchema]} />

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
            {parentShow ? (
              <>
                <BreadcrumbItem>
                  <BreadcrumbLink asChild>
                    <Link href="/shows">Shows</Link>
                  </BreadcrumbLink>
                </BreadcrumbItem>
                <BreadcrumbSeparator />
                <BreadcrumbItem>
                  <BreadcrumbLink asChild>
                    <Link href={`/shows/${parentShow.slug}`}>{parentShow.title}</Link>
                  </BreadcrumbLink>
                </BreadcrumbItem>
                <BreadcrumbSeparator />
              </>
            ) : (
              <>
                <BreadcrumbItem>
                  <BreadcrumbLink asChild>
                    <Link href="/arrangements">Arrangements</Link>
                  </BreadcrumbLink>
                </BreadcrumbItem>
                <BreadcrumbSeparator />
              </>
            )}
            <BreadcrumbItem>
              <BreadcrumbPage>{arr.title}</BreadcrumbPage>
            </BreadcrumbItem>
          </BreadcrumbList>
        </Breadcrumb>

        {/* Arrangement Header. Without art, the text takes the full width. */}
        <div className={displayImage ? "grid grid-cols-1 lg:grid-cols-2 gap-6 lg:gap-8 mb-12" : "mb-12 max-w-3xl"}>
          {displayImage && (
            <div className="relative bg-muted rounded-lg overflow-hidden aspect-video">
              <Image
                src={displayImage}
                alt={arr.title || 'Arrangement image'}
                fill
                className="object-cover"
                sizes="(max-width: 1024px) 100vw, 50vw"
                priority
              />
            </div>
          )}

          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2 mb-3">
              {arr.scene && (
                <Badge variant="outline" className="text-sm">{String(arr.scene)}</Badge>
              )}
              {displayGrade && (
                <Badge variant="secondary" className="text-sm">{displayGrade}</Badge>
              )}
              {arr.year && (
                <Badge variant="outline" className="text-sm">{arr.year}</Badge>
              )}
            </div>

            <h1 className="text-3xl sm:text-4xl font-heading font-bold mb-3 text-foreground">{arr.title}</h1>

            {parentShow && (
              <p className="text-lg text-foreground mb-4">
                From{" "}
                <Link href={`/shows/${parentShow.slug}`} className="font-medium underline underline-offset-4">
                  {parentShow.title}
                </Link>
              </p>
            )}

            {arr.description && (
              <p className="text-base sm:text-lg text-muted-foreground mb-6 max-w-prose">{arr.description}</p>
            )}

            <SourcePieces
              part={arr}
              pieces={arr.pieces}
              className="mb-6"
            />

            <div className="flex flex-col sm:flex-row flex-wrap gap-3 mb-6">
              {track && (
                <PlayQueueButton tracks={[track]} showTitle={parentShow?.title} label="Play" className="w-full sm:w-auto" />
              )}
              <AddToShowButton
                arrangement={{
                  id: arr.id,
                  slug: arr.slug,
                  title: arr.title || 'Arrangement',
                  scene: (ARRANGEMENT_SCENES as readonly string[]).includes(arr.scene ?? '') ? (arr.scene as ArrangementScene) : null,
                  durationSeconds: arr.durationSeconds,
                  composer: arr.composer,
                  audioUrl,
                  showId: parentShow?.id ?? null,
                  showTitle: parentShow?.title ?? null,
                  showSlug: parentShow?.slug ?? null,
                }}
                source="arrangement-page"
                className="h-11 w-full px-8 sm:w-auto"
              />
              <PerusalScoreButton
                slug={arr.slug}
                title={arr.title}
                showTitle={parentShow?.title}
                kind={scoreKinds[arr.id]}
                readsQuery
                size="lg"
                className="w-full sm:w-auto"
              />
              <Button size="lg" variant="outline" className="w-full sm:w-auto" asChild>
                <Link href={arrangementContactHref(arr.title || 'this arrangement')}>Ask about this arrangement</Link>
              </Button>
              <Link
                href={contactHref(`Score: ${arr.title}`)}
                className="inline-flex min-h-11 items-center text-sm font-medium text-foreground underline underline-offset-4"
              >
                Ask for the score
              </Link>
            </div>

            <ul className="grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-2 text-sm text-foreground">
              {arr.composer && (
                <li className="flex items-start gap-2">
                  <Music2 className="w-4 h-4 mt-0.5 shrink-0 text-muted-foreground" aria-hidden="true" />
                  <span><span className="font-medium">Composer:</span> {arr.composer}</span>
                </li>
              )}
              {arr.arranger && (
                <li className="flex items-start gap-2">
                  <Music className="w-4 h-4 mt-0.5 shrink-0 text-muted-foreground" aria-hidden="true" />
                  <span><span className="font-medium">Winds:</span> {arr.arranger}</span>
                </li>
              )}
              {arr.percussionArranger && (
                <li className="flex items-start gap-2">
                  <Music className="w-4 h-4 mt-0.5 shrink-0 text-muted-foreground" aria-hidden="true" />
                  <span><span className="font-medium">Percussion:</span> {arr.percussionArranger}</span>
                </li>
              )}
              {arr.durationSeconds && (
                <li className="flex items-start gap-2">
                  <Clock className="w-4 h-4 mt-0.5 shrink-0 text-muted-foreground" aria-hidden="true" />
                  <span><span className="font-medium">Duration:</span> {durationLabel(arr.durationSeconds)}</span>
                </li>
              )}
              {displayEnsembleSize && (
                <li className="flex items-start gap-2">
                  <Users className="w-4 h-4 mt-0.5 shrink-0 text-muted-foreground" aria-hidden="true" />
                  <span><span className="font-medium">Ensemble:</span> {displayEnsembleSize}</span>
                </li>
              )}
              {arr.commissioned && (
                <li className="flex items-start gap-2">
                  <FileText className="w-4 h-4 mt-0.5 shrink-0 text-muted-foreground" aria-hidden="true" />
                  <span><span className="font-medium">Written for:</span> {arr.commissioned}</span>
                </li>
              )}
            </ul>
          </div>
        </div>

        {track && (
          <div id="audio-player" className="mb-12 scroll-mt-8">
            <AudioPlayerComponent
              tracks={[track]}
              showTitle={parentShow?.title}
              title="Listen to this arrangement"
              allowDownload={false}
            />
          </div>
        )}

        {parentShow && siblings.length > 1 && (
          <section className="mb-12 max-w-3xl" aria-labelledby="siblings-heading">
            <h2 id="siblings-heading" className="text-2xl font-heading font-bold mb-2 text-foreground">
              The full show:{" "}
              <Link href={`/shows/${parentShow.slug}`} className="underline underline-offset-4">{parentShow.title}</Link>
            </h2>
            <ShowParts parts={siblings} showTitle={parentShow.title} compact currentId={arr.id} />
          </section>
        )}

        <ResaleCallout kind="arrangement" title={arr.title || 'this arrangement'} className="mb-12" />

        {/* Additional Files Section */}
        {files && files.length > 1 && (
          <div className="mb-12">
            <h2 className="text-2xl font-heading font-bold mb-4 text-foreground">Related Files</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {files.filter((f) => f.fileType !== 'audio').map((file) => (
                <Card key={file.id} className="hover:shadow-md transition-shadow">
                  <CardContent className="p-4">
                    <div className="flex items-center gap-3">
                      <FileText className="w-8 h-8 text-brand-midnight" />
                      <div className="flex-1 min-w-0">
                        <div className="text-sm font-medium text-foreground truncate">{file.originalName || file.fileName}</div>
                        <div className="text-xs text-muted-foreground capitalize">{file.fileType}</div>
                      </div>
                      {file.url && (
                        <Button variant="ghost" size="sm" asChild>
                          <Link href={file.url} target="_blank" rel="noopener noreferrer">
                            <Download className="w-4 h-4" />
                          </Link>
                        </Button>
                      )}
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
