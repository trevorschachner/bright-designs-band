/** Pure formatting helpers for /about, kept apart from the page so they can be tested. */

/** "Mark Shelton" -> "MS". At most two letters: first and last name. */
export function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return '';
  const first = parts[0][0];
  const last = parts.length > 1 ? parts[parts.length - 1][0] : '';
  return (first + last).toUpperCase();
}

/**
 * Splits a team role like "Co-Founder & CEO · Arranger, Visual Designer, Educator"
 * into the title before the first " · " and the crafts after it, as a list.
 */
export function splitRole(role: string): { title: string; crafts: string[] } {
  const [title, ...rest] = role.split(' · ');
  const crafts = rest
    .join(', ')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
  return { title: title.trim(), crafts };
}

/** "Alpharetta High School" -> "Alpharetta HS". */
export function shortSchoolName(name: string): string {
  return name.replace(/\bHigh School\b/g, 'HS');
}

/**
 * Drops the city when the school name already says it:
 * ("Clinton High School", "Clinton, SC") -> "SC".
 */
export function schoolPlace(name: string, location: string): string {
  const [city, state] = location.split(',').map((s) => s.trim());
  if (state && city && name.toLowerCase().includes(city.toLowerCase())) return state;
  return location;
}

/** The first sentence of a quote, ending at the first ". ", "! " or "? ". */
export function firstSentence(text: string): string {
  const match = text.match(/^.*?[.!?](?=\s|$)/);
  return match ? match[0] : text;
}

/** Sentence `index` of a quote (0 is the first). Falls back to the whole text. */
export function sentenceAt(text: string, index: number): string {
  const sentences = text.match(/[^.!?]+[.!?]+(?=\s|$)/g)?.map((s) => s.trim()) ?? [];
  return sentences[index] ?? text;
}

export type RichPart = { text: string; emphasis: boolean };

/** Splits "a **b** c" into plain and emphasized parts. Unpaired ** stays literal. */
export function parseEmphasis(text: string): RichPart[] {
  const parts: RichPart[] = [];
  const re = /\*\*(.+?)\*\*/g;
  let last = 0;
  for (let m = re.exec(text); m; m = re.exec(text)) {
    if (m.index > last) parts.push({ text: text.slice(last, m.index), emphasis: false });
    parts.push({ text: m[1], emphasis: true });
    last = m.index + m[0].length;
  }
  if (last < text.length) parts.push({ text: text.slice(last), emphasis: false });
  return parts;
}

/** How many bands are on the client list, and how many states they are in (a band with no location adds no state). */
export function clientReach(clients: readonly { location: string }[]): { bands: number; states: number } {
  const states = new Set(
    clients.map((c) => c.location.split(',')[1]?.trim()).filter((state): state is string => Boolean(state)),
  );
  return { bands: clients.length, states: states.size };
}

/** Fill {bands} and {states} in a line of copy. */
export function fillReach(text: string, reach: { bands: number; states: number }): string {
  return text.replace('{bands}', String(reach.bands)).replace('{states}', String(reach.states));
}
