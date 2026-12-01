import { displayTagName } from '@/lib/tags';
import { bandSizeLabel } from '@/lib/filters/labels';

/**
 * What a catalog card (grid or list) says about a show at a glance. Pure, so
 * the grid card, the list row and their tests agree.
 */

type TagRow = { tag: { id: number; name: string } };

/** "Intermediate · Small band · 7:42": the facts that tell two shows apart, blanks dropped. */
export function showFacts(show: { difficulty?: string | null; ensembleSize?: string | null; duration?: string | null }): string[] {
  return [show.difficulty || null, bandSizeLabel(show.ensembleSize), show.duration || null].filter(
    (v): v is string => Boolean(v)
  );
}

/**
 * Tag names as shown, de-duplicated after the "Theme: " prefix is dropped (a
 * show tagged both "Dark" and "Theme: Dark" read "Dark, Dark"), and without a
 * tag that only repeats the band size ("Small Band" next to "Small band").
 */
export function displayTags(rows: TagRow[] | undefined, ensembleSize?: string | null): { id: number; name: string }[] {
  const seen = new Set<string>();
  const size = bandSizeLabel(ensembleSize)?.toLowerCase();
  if (size) seen.add(size);
  const out: { id: number; name: string }[] = [];
  for (const { tag } of rows ?? []) {
    const name = displayTagName(tag.name);
    const key = name.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    out.push({ id: tag.id, name });
  }
  return out;
}

/**
 * A part title as a card shows it. Placeholder numbering says nothing about
 * the music: "Part 3 - Original Composition" reads "Original Composition",
 * and a bare "Part 2" is dropped (null).
 */
export function partTitle(title: string | null | undefined): string | null {
  const t = (title ?? '').trim().replace(/^part\s*\d+\s*[-–—:]\s*/i, '');
  return !t || /^part\s*\d+$/i.test(t) ? null : t;
}

/** The parts' titles in show order, for one "Music:" line. Untitled and placeholder parts drop out. */
export function musicLine(arrangements: { title: string | null }[] | undefined): string {
  return (arrangements ?? [])
    .map((a) => partTitle(a.title))
    .filter((t): t is string => Boolean(t))
    .join(' · ');
}
