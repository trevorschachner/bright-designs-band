/**
 * DESIGN.md, enforced. Scans the public site's source (app/ and components/,
 * minus admin) for the class names DESIGN.md bans. A failure names the file,
 * line and rule; fix the class rather than growing the allowlist.
 */
import { describe, expect, it } from "vitest"
import { readdirSync, readFileSync, statSync } from "fs"
import path from "path"

const ROOT = path.resolve(__dirname, "../..")
const SCAN = ["app", "components"]
const SKIP = [
  "app/admin",
  "components/features/admin",
  "__tests__",
]

type Rule = { name: string; re: RegExp; test?: (m: RegExpMatchArray) => boolean }

const PALETTE =
  "slate|gray|zinc|neutral|stone|red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose"

const RULES: Rule[] = [
  {
    name: "raw Tailwind palette colour (use a role token: foreground, muted-foreground, destructive, success, white/NN on Midnight)",
    re: new RegExp(
      String.raw`(?<![\w-])(?:bg|text|border|ring|ring-offset|from|to|via|fill|stroke|divide|outline|decoration|placeholder|caret|accent|shadow)-(?:${PALETTE})-\d{2,3}(?![\w-])`,
      "g",
    ),
  },
  { name: "hex colour in a class name (use a token)", re: /-\[#[0-9a-fA-F]{3,8}\]/g },
  { name: "transition-all (name the property: transition-colors, -shadow, -transform, -opacity)", re: /(?<![\w-])transition-all(?![\w-])/g },
  {
    name: "text smaller than 12px",
    re: /(?<![\w-])text-\[(\d*\.?\d+)(px|rem)\]/g,
    test: m => (m[2] === "px" ? Number(m[1]) < 12 : Number(m[1]) < 0.75),
  },
  {
    name: "yellow as text, icon or ring colour (yellow is a fill; use foreground or brand-midnight)",
    re: /(?<![\w-])(?:text|ring|fill|stroke|outline|placeholder|caret)-(?:primary|action|brand-electric)(?:\/\d+)?(?![\w-])/g,
  },
]

/**
 * Yellow is allowed as text or icon colour on a Midnight background (6.6:1 or
 * better). Each entry: the file, a snippet unique to the allowed line, and why.
 */
const YELLOW_ON_DARK: { file: string; snippet: string; why: string }[] = [
  { file: "components/features/testimonials.tsx", snippet: 'text-sm text-brand-electric', why: "director title inside the Midnight testimonials band" },
  { file: "components/features/services/season-timeline.tsx", snippet: "`text-brand-electric ${large", why: "milestone labels on the Midnight season timeline panel" },
  { file: "app/about/page.tsx", snippet: "tracking-[-0.02em] text-brand-electric md:mb-8", why: "member tagline on the Midnight about page" },
  { file: "app/about/page.tsx", snippet: "tracking-[-0.01em] text-brand-electric", why: "intro subtitle on the Midnight about page" },
  { file: "components/forms/free-show-form.tsx", snippet: "bg-brand-midnight font-heading", why: "step number in a Midnight circle" },
  { file: "app/blog/case-studies/page.tsx", snippet: '<Trophy className="w-3 h-3 text-brand-electric"', why: "trophy inside a secondary (Midnight) Badge" },
  { file: "app/blog/case-studies/[school]/page.tsx", snippet: '<Trophy className="w-3 h-3 text-brand-electric"', why: "trophy inside a secondary (Midnight) Badge" },
  { file: "app/indoor-winds-2027/page.tsx", snippet: 'relative inline-block text-brand-electric', why: "'free' in the Midnight hero headline" },
  { file: "app/indoor-winds-2027/page.tsx", snippet: "bg-brand-midnight font-heading text-2xl", why: "step number in a Midnight circle" },
  { file: "app/indoor-winds-2027/page.tsx", snippet: '<Trophy className="h-7 w-7 text-brand-electric"', why: "trophy on a Midnight tile" },
  { file: "app/indoor-winds-2027/page.tsx", snippet: "shrink-0 text-brand-electric", why: "checkmarks in the Midnight entry panel" },
  { file: "app/indoor-winds-2027/page.tsx", snippet: "bg-brand-electric/10 px-4", why: "giveaway label on the Midnight hero" },
]

/** Other one-off exceptions, each with a reason. */
const OTHER: { file: string; snippet: string; why: string }[] = [
  { file: "app/indoor-winds-2027/page.tsx", snippet: "bg-[#FF0000]", why: "OpenMarch drill-chart marker red, the same literal as the drill-year-art.tsx SVG" },
]

function walk(dir: string, out: string[] = []): string[] {
  for (const name of readdirSync(dir)) {
    const abs = path.join(dir, name)
    const rel = path.relative(ROOT, abs).split(path.sep).join("/")
    if (SKIP.some(s => rel === s || rel.startsWith(`${s}/`) || rel.split("/").includes(s))) continue
    if (statSync(abs).isDirectory()) walk(abs, out)
    else if (/\.(tsx?|css)$/.test(name)) out.push(rel)
  }
  return out
}

function violations() {
  const found: string[] = []
  for (const file of SCAN.flatMap(d => walk(path.join(ROOT, d)))) {
    const lines = readFileSync(path.join(ROOT, file), "utf8").split("\n")
    lines.forEach((line, i) => {
      for (const rule of RULES) {
        for (const m of line.matchAll(rule.re)) {
          if (rule.test && !rule.test(m)) continue
          const allowed = [...YELLOW_ON_DARK, ...OTHER].some(a => a.file === file && line.includes(a.snippet))
          if (!allowed) found.push(`${file}:${i + 1}  ${m[0]}  — ${rule.name}`)
        }
      }
    })
  }
  return found
}

describe("DESIGN.md class rules (public site)", () => {
  it("has no banned colour, motion or size classes", () => {
    expect(violations()).toEqual([])
  })

  it("every allowlist entry still matches a line (no stale exceptions)", () => {
    const stale = [...YELLOW_ON_DARK, ...OTHER].filter(a => {
      try {
        return !readFileSync(path.join(ROOT, a.file), "utf8").includes(a.snippet)
      } catch {
        return true
      }
    })
    expect(stale).toEqual([])
  })
})
