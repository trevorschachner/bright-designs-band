'use client';

import Link from "next/link";
import Image from "next/image";
import { Music } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { CatalogPlayButton } from "@/components/features/catalog/CatalogPlayButton";
import type { ShowCardItem } from "./ShowCard";
import { showArt } from '@/lib/media/show-art';
import { displayTags, musicLine, showFacts } from './card-facts';

interface ShowListViewProps {
  item: ShowCardItem;
  isLoading?: boolean;
  priority?: boolean;
}

/**
 * One show as a row: art (with the same play button as the grid card), title,
 * facts, a two-line description, the music and the tags. The whole row is one
 * <Link> overlay; the play button sits above it.
 */
export function ShowListView({ item: show, isLoading, priority = false }: ShowListViewProps) {
  if (isLoading) {
    return <ShowListViewSkeleton />;
  }

  const art = showArt(show);
  const facts = [show.year ? String(show.year) : null, ...showFacts(show)].filter(Boolean).join(" · ");
  const tags = displayTags(show.showsToTags, show.ensembleSize).slice(0, 5);
  const music = musicLine(show.arrangements);
  const track = show.preview ? { ...show.preview, showTitle: show.title, imageUrl: art ?? undefined } : null;

  return (
    <Card className="group relative overflow-hidden bg-card transition-shadow hover:shadow-md">
      <Link
        href={`/shows/${show.slug}`}
        aria-label={show.title}
        className="absolute inset-0 z-[1] rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      />
      <div className="flex flex-col sm:flex-row">
        <div className="relative w-full sm:w-64 shrink-0 aspect-video bg-muted">
          <Image
            src={art ?? "/placeholder.svg"}
            alt=""
            fill
            className="object-cover"
            sizes="(max-width: 640px) 100vw, 256px"
            priority={priority}
          />
          {track && (
            <div className="absolute bottom-3 right-3 z-[2]">
              <CatalogPlayButton variant="poster" track={track} />
            </div>
          )}
        </div>

        <div className="flex-1 min-w-0 p-4 sm:p-5">
          <h3 className="font-heading text-lg font-semibold leading-snug break-words sm:text-xl">{show.title}</h3>
          <p className="mt-1 text-sm text-muted-foreground tabular-nums">{facts}</p>
          <p className="mt-3 text-[0.9375rem] leading-6 text-foreground/80 line-clamp-2">{show.description}</p>
          {music && (
            <p className="mt-3 flex gap-2 text-sm text-foreground">
              <Music className="w-4 h-4 mt-0.5 shrink-0 text-muted-foreground" aria-hidden="true" />
              <span className="line-clamp-1">
                <span className="sr-only">Music: </span>
                {music}
              </span>
            </p>
          )}
          {tags.length > 0 && (
            <p className="mt-3 text-xs text-muted-foreground">
              <span className="sr-only">Tags: </span>
              {tags.map((t) => t.name).join(" · ")}
            </p>
          )}
        </div>
      </div>
    </Card>
  );
}

export function ShowListViewSkeleton() {
  return (
    <Card className="overflow-hidden">
      <div className="flex flex-col sm:flex-row">
        <Skeleton className="w-full sm:w-64 aspect-video rounded-none" />
        <div className="flex-1 p-5 space-y-2">
          <Skeleton className="h-6 w-3/4" />
          <Skeleton className="h-4 w-1/2" />
          <Skeleton className="h-4 w-full" />
          <Skeleton className="h-4 w-2/3" />
        </div>
      </div>
    </Card>
  );
}
