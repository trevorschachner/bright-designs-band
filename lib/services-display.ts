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
