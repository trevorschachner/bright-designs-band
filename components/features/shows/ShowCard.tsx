'use client';
import Link from "next/link";
import Image from "next/image";
import { ArrowRight, Music } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { CatalogPlayButton } from "@/components/features/catalog/CatalogPlayButton";
import { leadSentences } from '@/lib/display';
import { showArt } from '@/lib/media/show-art';
import { displayTags, musicLine, showFacts } from './card-facts';

// Define a flexible type that covers both Show (full) and ShowSummary (partial)
export interface ShowCardItem {
  id: number;
  slug: string;
  title: string;
  description: string | null;
  year: number | null;
  difficulty: string | null;
  duration: string | null;
  thumbnailUrl: string | null;
  graphicUrl: string | null;
  imageUrl?: string | null;
  ensembleSize?: string | null;
  /** The first part with public audio: what the card's play button plays. */
  preview?: { src: string; title: string; arrangementId: number } | null;
  showsToTags?: { tag: { id: number; name: string } }[];
  arrangements?: { id: number; slug: string; title: string | null; scene?: string | null }[];
  [key: string]: any; // Allow other properties
}

interface ShowCardProps {
  item: ShowCardItem;
  isLoading?: boolean;
  priority?: boolean;
  /** The home page's featured layout: full card at every width, one-sentence lead, "View show". */
  featured?: boolean;
}

/**
 * Grid sizes for the one card image. Below `sm` the card is a compact row
 * with a 96 px thumbnail, so the phone breakpoint asks for 96 px, not 100vw.
 */
export const SHOW_CARD_IMAGE_SIZES = "(max-width: 640px) 96px, (max-width: 1024px) 50vw, 33vw";

/**
 * One show in the catalog grid, built like the home page's featured card
 * (app/page.tsx): art with a real play button, the title, one line of facts
 * (difficulty · band size · length · year), a two-line lead, the music in one
 * line and at most two tags. Below `sm` it is a compact row: thumbnail, title,
 * facts and the play button, so a phone shows several shows per screen.
 *
 * The whole card is one <Link> (an overlay); the play button sits above it.
 */
export function ShowCard({ item: show, isLoading, priority = false, featured = false }: ShowCardProps) {
  if (isLoading || !show) {
    return <ShowCardSkeleton />;
  }
  if (featured) return <FeaturedShowCard show={show} />;
  const href = `/shows/${show.slug}`;
  const art = showArt(show);
  const facts = [...showFacts(show), show.year ? String(show.year) : null].filter(Boolean).join(" · ");
  const tags = displayTags(show.showsToTags, show.ensembleSize).slice(0, 2);
  const music = musicLine(show.arrangements);
  const track = show.preview ? { ...show.preview, showTitle: show.title, imageUrl: art ?? undefined } : null;

  return (
    <Card className="group relative flex overflow-hidden bg-card transition-shadow hover:shadow-md sm:flex-col">
      <Link
        href={href}
        aria-label={show.title}
        className="absolute inset-0 z-[1] rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      />
      <div className="relative m-3 w-24 h-24 shrink-0 overflow-hidden rounded-md bg-muted sm:m-0 sm:w-full sm:h-auto sm:aspect-video sm:rounded-none">
        <Image
          src={art ?? "/placeholder.svg"}
          alt=""
          fill
          className="object-cover"
          sizes={SHOW_CARD_IMAGE_SIZES}
          priority={priority}
        />
        {track && (
          <div className="absolute bottom-3 right-3 z-[2] hidden sm:block">
            <CatalogPlayButton variant="poster" track={track} />
          </div>
        )}
      </div>

      <div className="flex min-w-0 flex-1 flex-col py-3 pr-3 sm:p-5">
        <h3 className="font-heading text-base font-semibold leading-snug break-words line-clamp-2 sm:text-lg">{show.title}</h3>
        <p className="mt-1 text-sm text-muted-foreground tabular-nums">{facts}</p>

        <div className="mt-3 hidden sm:block">
          <p className="text-[0.9375rem] leading-6 text-foreground/80 line-clamp-2">{leadSentences(show.description)}</p>
        </div>

        {music && (
          <p className="mt-3 hidden gap-2 text-sm text-foreground sm:flex">
            <Music className="w-4 h-4 mt-0.5 shrink-0 text-muted-foreground" aria-hidden="true" />
            <span className="line-clamp-2">
              <span className="sr-only">Music: </span>
              {music}
            </span>
          </p>
        )}

        {tags.length > 0 && (
          <p className="mt-auto hidden pt-3 text-xs text-muted-foreground sm:block">
            <span className="sr-only">Tags: </span>
            {tags.map((t) => t.name).join(" · ")}
          </p>
        )}
      </div>

      {track && (
        <div className="relative z-[2] flex items-center pr-3 sm:hidden">
          <CatalogPlayButton variant="round" track={track} />
        </div>
      )}
    </Card>
  );
}

/**
 * The home page's featured card (DESIGN.md "Show card"): 16:9 art with the
 * play button, title, one line of facts, the whole first sentence held to four
 * lines, the music held to two lines, and "View show" lined up at the bottom.
 */
function FeaturedShowCard({ show }: { show: ShowCardItem }) {
  const art = showArt(show);
  const arrangements = show.arrangements ?? [];
  return (
    <Card className="group relative flex flex-col overflow-hidden transition-shadow hover:shadow-lg">
      {/* The whole card opens the show; the play button and nothing else sits above this link. */}
      <Link
        href={`/shows/${show.slug}`}
        aria-label={show.title}
        className="absolute inset-0 z-[1] rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      />
      <div className="relative w-full aspect-video bg-muted">
        <Image
          src={art ?? "/placeholder.svg"}
          alt=""
          fill
          className="object-cover"
          sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
        />
        {show.preview && (
          <div className="absolute bottom-3 right-3 z-[2]">
            <CatalogPlayButton
              variant="poster"
              track={{ ...show.preview, showTitle: show.title, imageUrl: art ?? undefined }}
            />
          </div>
        )}
      </div>
      <div className="flex flex-1 flex-col p-6">
        <h3 className="plus-h4">{show.title}</h3>
        <p className="plus-caption text-muted-foreground mt-1">
          {[show.year, show.difficulty, show.duration].filter(Boolean).join(" · ")}
        </p>
        {/* The whole first sentence, not a clipped paragraph; four lines kept even when shorter, so every card has the same shape. */}
        <p className="mt-3 text-[0.9375rem] leading-6 text-foreground/80 line-clamp-4 min-h-[4lh]">{leadSentences(show.description, 1)}</p>
        {arrangements.length > 0 && (
          <p className="mt-4 flex gap-2 text-sm font-medium text-foreground">
            <Music className="w-4 h-4 mt-0.5 shrink-0 text-muted-foreground" aria-hidden="true" />
            {/* Two lines kept even when shorter, so View show lines up. */}
            <span className="line-clamp-2 min-h-[2lh]">
              <span className="sr-only">Music: </span>
              {arrangements.map((a) => a.title || "Untitled").join(" · ")}
            </span>
          </p>
        )}
        <span className="mt-auto pt-6 inline-flex items-center text-sm font-medium text-foreground" aria-hidden="true">
          View show
          <ArrowRight className="ml-1.5 w-4 h-4 transition-transform group-hover:translate-x-1" />
        </span>
      </div>
    </Card>
  );
}

export function ShowCardSkeleton() {
  return (
    <Card className="flex overflow-hidden sm:flex-col">
      <Skeleton className="m-3 w-24 h-24 shrink-0 rounded-md sm:m-0 sm:w-full sm:h-auto sm:aspect-video sm:rounded-none" />
      <div className="flex-1 space-y-2 py-3 pr-3 sm:p-5">
        <Skeleton className="h-5 w-3/4" />
        <Skeleton className="h-4 w-1/2" />
        <Skeleton className="hidden h-4 w-full sm:block" />
        <Skeleton className="hidden h-4 w-2/3 sm:block" />
      </div>
    </Card>
  );
}
