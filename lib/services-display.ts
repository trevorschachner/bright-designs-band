/** Pure helpers for /services, kept apart from the page so they can be tested. */

export type InlinePart =
  | { kind: 'text'; text: string }
  | { kind: 'em'; text: string }
  | { kind: 'link'; text: string; href: string };

/**
 * Splits "a **b** [c](/d)" into plain, emphasized and link parts.
 * Unpaired markers stay literal.
 */
export function parseInline(text: string): InlinePart[] {
  const parts: InlinePart[] = [];
  const re = /\*\*(.+?)\*\*|\[([^\]]+)\]\(([^)\s]+)\)/g;
  let last = 0;
  for (let m = re.exec(text); m; m = re.exec(text)) {
    if (m.index > last) parts.push({ kind: 'text', text: text.slice(last, m.index) });
    if (m[1] !== undefined) parts.push({ kind: 'em', text: m[1] });
    else parts.push({ kind: 'link', text: m[2], href: m[3] });
    last = m.index + m[0].length;
  }
  if (last < text.length) parts.push({ kind: 'text', text: text.slice(last) });
  return parts;
}

/** The first `n` sentences of a quote, each ending at ".", "!" or "?" before a space or the end. */
export function firstSentences(text: string, n: number): string {
  return quoteSentences(text, 0, n);
}

/** `n` sentences of a quote starting at sentence `from` (0-based). Returns the whole text when it has no sentence breaks. */
export function quoteSentences(text: string, from: number, n: number): string {
  const sentences = text.match(/[^.!?]*[.!?]+(?=\s|$)/g);
  if (!sentences || n <= 0) return text;
  return sentences.slice(Math.max(0, from), Math.max(0, from) + n).join('').trim();
}

/** Splits text around the first occurrence of `highlight`; null when it isn't there. */
export function splitHighlight(
  text: string,
  highlight: string,
): { before: string; mark: string; after: string } | null {
  const i = highlight ? text.indexOf(highlight) : -1;
  if (i < 0) return null;
  return { before: text.slice(0, i), mark: highlight, after: text.slice(i + highlight.length) };
}

/** Replaces {name} placeholders. Unknown names stay as written. */
export function fillTemplate(template: string, vars: Record<string, string>): string {
  return template.replace(/\{(\w+)\}/g, (whole, name: string) => vars[name] ?? whole);
}

type StopRef = { id: string };
type BarRef = { from: string; to: string };

/**
 * CSS grid columns for a timeline bar: `start` is the 1-based column of its
 * first stop, `end` the exclusive line after its last stop.
 */
export function barColumns(stops: StopRef[], bar: BarRef): { start: number; end: number } {
  const from = stops.findIndex((s) => s.id === bar.from);
  const to = stops.findIndex((s) => s.id === bar.to);
  if (from < 0 || to < 0 || to < from) {
    throw new Error(`Timeline bar ${bar.from}→${bar.to} doesn't match the stops`);
  }
  return { start: from + 1, end: to + 2 };
}

/** True when a bar runs from the first stop to the last. */
export function spansWholeLine(stops: StopRef[], bar: BarRef): boolean {
  return stops.length > 0 && bar.from === stops[0].id && bar.to === stops[stops.length - 1].id;
}

/**
 * For the stacked phone timeline: the bars listed under each stop (those that
 * start there), leaving out bars that span the whole line.
 */
export function barsByStartStop<B extends BarRef>(stops: StopRef[], bars: B[]): Map<string, B[]> {
  const map = new Map<string, B[]>(stops.map((s) => [s.id, []]));
  for (const bar of bars) {
    if (spansWholeLine(stops, bar)) continue;
    barColumns(stops, bar); // validates
    map.get(bar.from)!.push(bar);
  }
  return map;
}
