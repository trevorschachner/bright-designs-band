'use client';

import Link from "next/link";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Music, MessageSquare } from "lucide-react";
import { arrangementContactHref } from "@/lib/contact-link";
import type { ArrangementListItem } from "@/lib/services/arrangements";
import { CatalogPlayButton } from "./CatalogPlayButton";
import { durationLabel } from "@/lib/display";
import { AddToShowButton } from "@/components/features/build/AddToShowButton";
import type { BuildArrangement } from "@/lib/build/types";

const toTrack = (arrangement: ArrangementListItem, src: string) => ({
  src,
  title: arrangement.title || 'Arrangement',
  showTitle: arrangement.showArrangements?.[0]?.show?.title,
  arrangementId: arrangement.id,
});

/** A catalog row as the show builder takes it. The role is filled in when /build refreshes its lines. */
const toBuild = (arrangement: ArrangementListItem, audioUrl: string | undefined): BuildArrangement => {
  const show = arrangement.showArrangements?.[0]?.show;
  return {
    id: arrangement.id,
    slug: arrangement.slug,
    title: arrangement.title || 'Arrangement',
    scene: null,
    durationSeconds: arrangement.durationSeconds,
    composer: arrangement.composer,
    audioUrl: audioUrl ?? null,
    showId: show?.id ?? null,
    showTitle: show?.title ?? null,
    showSlug: show?.slug ?? null,
  };
};

/**
 * One server-rendered page of arrangements: the table (sm and up) and the
 * compact rows (below sm). Audio plays through the site-wide player.
 */
export function ArrangementResults({ items }: { items: ArrangementListItem[] }) {
  return (
    <>
    <div className="hidden sm:block">
      <div className="rounded-md border mb-8 bg-card text-card-foreground shadow-sm">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-[27%]">Title</TableHead>
              <TableHead className="w-[19%]">Show</TableHead>
              <TableHead className="w-[15%]">Composer</TableHead>
              <TableHead className="w-[7%]">Length</TableHead>
              <TableHead className="w-[11%]">Audio</TableHead>
              <TableHead className="w-[21%] text-right"><span className="sr-only">Add to your show, or ask</span></TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {items.map((arrangement) => {
              const title = arrangement.title || 'Arrangement';
              const audio = (arrangement.files || []).find((f) => f.fileType === 'audio');
              const associatedShow = arrangement.showArrangements?.[0]?.show;

              return (
                <TableRow key={arrangement.id} className="group">
                  <TableCell className="font-medium">
                    <Link
                      href={`/arrangements/${arrangement.slug}`}
                      className="text-brand-midnight hover:underline font-heading text-lg"
                    >
                      {title}
                    </Link>
                  </TableCell>
                  <TableCell>
                    {associatedShow ? (
                      <Link href={`/shows/${associatedShow.slug}`} className="text-foreground/80 underline-offset-4 hover:underline">
                        {associatedShow.title}
                      </Link>
                    ) : (
                      <span className="text-muted-foreground text-sm">Not part of a show</span>
                    )}
                  </TableCell>
                  <TableCell>{arrangement.composer || <span className="text-muted-foreground">—</span>}</TableCell>
                  <TableCell>
                    <span className="tabular-nums text-muted-foreground">{durationLabel(arrangement.durationSeconds)}</span>
                  </TableCell>
                  <TableCell>
                    {audio ? (
                      <CatalogPlayButton variant="table" track={toTrack(arrangement, audio.url)} />
                    ) : (
                      <span className="text-xs text-muted-foreground">No audio</span>
                    )}
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="flex items-center justify-end gap-1">
                    <AddToShowButton arrangement={toBuild(arrangement, audio?.url)} source="catalog" />
                    <Button variant="ghost" size="sm" asChild className="h-9 w-9 p-0">
                      <Link href={arrangementContactHref(title)} title="Ask about this arrangement">
                        <MessageSquare className="w-4 h-4" aria-hidden="true" />
                        <span className="sr-only">Ask about {title}</span>
                      </Link>
                    </Button>
                    </div>
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </div>
    </div>

    {/* Phones: play, then the title on its own line and the show and composer on the next, full width. */}
    <ul className="sm:hidden space-y-2 mb-8">
      {items.map((arrangement) => {
        const title = arrangement.title || 'Arrangement';
        const audio = (arrangement.files || []).find((f) => f.fileType === 'audio');
        const associatedShow = arrangement.showArrangements?.[0]?.show;
        const duration = arrangement.durationSeconds;

        return (
          <li key={arrangement.id} className="flex items-start gap-3 rounded-lg border bg-card text-card-foreground shadow-sm px-3 py-3">
            {audio ? (
              <CatalogPlayButton variant="round" track={toTrack(arrangement, audio.url)} />
            ) : (
              <div className="shrink-0 w-11 h-11 rounded-full bg-muted flex items-center justify-center" aria-hidden="true">
                <Music className="w-4 h-4 text-muted-foreground" />
              </div>
            )}
            <div className="min-w-0 flex-1">
              <Link
                href={`/arrangements/${arrangement.slug}`}
                className="block font-semibold text-[0.9375rem] leading-snug text-brand-midnight hover:underline break-words"
              >
                {title}
              </Link>
              <p className="mt-0.5 text-sm text-muted-foreground line-clamp-2">
                {associatedShow ? (
                  <Link href={`/shows/${associatedShow.slug}`} className="text-foreground/80 underline underline-offset-2">
                    {associatedShow.title}
                  </Link>
                ) : (
                  'Not part of a show'
                )}
                {arrangement.composer && <> · {arrangement.composer}</>}
                {duration ? <> · <span className="tabular-nums">{durationLabel(duration)}</span></> : null}
              </p>
            </div>
            {/* Phones: the row adds to the show; asking is one tap away on the arrangement's page. */}
            <AddToShowButton arrangement={toBuild(arrangement, audio?.url)} source="catalog" variant="icon" />
          </li>
        );
      })}
    </ul>
    </>
  );
}
