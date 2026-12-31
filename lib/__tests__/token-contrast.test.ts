/**
 * DESIGN.md colour roles, measured. Reads the real token values from
 * app/globals.css (:root HSL triplets) and tailwind.config.ts (brand hexes)
 * and checks every documented text/background pair against its WCAG minimum.
 * If a token changes, this says which pair it broke.
 */
import { describe, expect, it } from "vitest"
import { readFileSync } from "fs"
import path from "path"

const ROOT = path.resolve(__dirname, "../..")
type RGB = [number, number, number]

function cssTokens(): Record<string, string> {
  const css = readFileSync(path.join(ROOT, "app/globals.css"), "utf8")
  const root = css.slice(css.indexOf(":root {"), css.indexOf("}", css.indexOf(":root {")))
  const out: Record<string, string> = {}
  for (const m of root.matchAll(/--([\w-]+):\s*([^;]+);/g)) out[m[1]] = m[2].trim()
  return out
}

function brandHexes(): Record<string, string> {
  const cfg = readFileSync(path.join(ROOT, "tailwind.config.ts"), "utf8")
  const brand = cfg.slice(cfg.indexOf("brand: {"), cfg.indexOf("}", cfg.indexOf("brand: {")))
  const out: Record<string, string> = {}
  for (const m of brand.matchAll(/"?([\w-]+)"?:\s*"(#[0-9A-Fa-f]{6})"/g)) out[m[1]] = m[2]
  return out
}

const TOKENS = cssTokens()
const BRAND = brandHexes()

function hslToRgb(h: number, s: number, l: number): RGB {
  s /= 100
  l /= 100
  const k = (n: number) => (n + h / 30) % 12
  const a = s * Math.min(l, 1 - l)
  const f = (n: number) => l - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)))
  return [f(0) * 255, f(8) * 255, f(4) * 255]
}

/** A CSS token (following var() aliases) or a brand name like "brand-midnight". */
function color(name: string): RGB {
  if (name === "white") return [255, 255, 255]
  if (name.startsWith("brand-")) {
    const hex = BRAND[name.slice(6)]
    if (!hex) throw new Error(`no brand colour ${name}`)
    return [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16)) as RGB
  }
  let value = TOKENS[name]
  for (let i = 0; value?.startsWith("var("); i++) value = TOKENS[value.slice(6, -1)]
  if (!value) throw new Error(`no token --${name}`)
  const [h, s, l] = value.replace(/%/g, "").split(/\s+/).map(Number)
  return hslToRgb(h, s, l)
}

/** `fg` at `alpha` over `bg`, as the browser composites it. */
function over(fg: RGB, alpha: number, bg: RGB): RGB {
  return fg.map((c, i) => c * alpha + bg[i] * (1 - alpha)) as RGB
}

function luminance([r, g, b]: RGB) {
  const ch = (v: number) => {
    v /= 255
    return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4
  }
  return 0.2126 * ch(r) + 0.7152 * ch(g) + 0.0722 * ch(b)
}

function contrast(a: RGB, b: RGB) {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x)
  return (hi + 0.05) / (lo + 0.05)
}

const bg = color("background")
const midnight = color("brand-midnight")
const lampshade = color("brand-lampshade")
const raised = color("brand-midnight-raised")

// [label, foreground, background, minimum]. Keep in step with DESIGN.md "Colour roles".
const PAIRS: [string, RGB, RGB, number][] = [
  ["foreground on background", color("foreground"), bg, 4.5],
  ["muted-foreground on background", color("muted-foreground"), bg, 4.5],
  ["muted-foreground on muted/30 (band)", color("muted-foreground"), over(color("muted"), 0.3, bg), 4.5],
  ["brand-midnight on background", midnight, bg, 4.5],
  ["brand-midnight on Lampshade panel", midnight, lampshade, 4.5],
  ["brand-midnight/80 on Lampshade panel", over(midnight, 0.8, lampshade), lampshade, 4.5],
  ["action-foreground on action (yellow button)", color("action-foreground"), color("action"), 4.5],
  ["secondary-foreground on secondary (Midnight button)", color("secondary-foreground"), color("secondary"), 4.5],
  ["accent-foreground on accent (Clear Sky hover)", color("accent-foreground"), color("accent"), 4.5],
  ["destructive on background", color("destructive"), bg, 4.5],
  ["destructive on destructive/10", color("destructive"), over(color("destructive"), 0.1, bg), 4.5],
  ["destructive-foreground on destructive", color("destructive-foreground"), color("destructive"), 4.5],
  ["success on background", color("success"), bg, 4.5],
  ["success on success/10", color("success"), over(color("success"), 0.1, bg), 4.5],
  ["success-foreground on success", color("success-foreground"), color("success"), 4.5],
  ["brand-sky-deep on background (large text only)", color("brand-sky-deep"), bg, 3],
  ["white on Midnight", color("white"), midnight, 4.5],
  ["white/80 on Midnight", over(color("white"), 0.8, midnight), midnight, 4.5],
  ["white/70 on Midnight", over(color("white"), 0.7, midnight), midnight, 4.5],
  ["white on midnight-raised", color("white"), raised, 4.5],
  ["white/80 on midnight-raised", over(color("white"), 0.8, raised), raised, 4.5],
  ["brand-sky on Midnight", color("brand-sky"), midnight, 4.5],
  ["brand-electric on Midnight", color("brand-electric"), midnight, 4.5],
  ["ring (focus) on background, non-text", color("ring"), bg, 3],
]

describe("token contrast (DESIGN.md minimums)", () => {
  it.each(PAIRS)("%s", (_label, fg, back, min) => {
    expect(contrast(fg, back)).toBeGreaterThanOrEqual(min)
  })

  it("Electric Yellow and Clear Sky fail as text on white, which is why they are fills there", () => {
    expect(contrast(color("brand-electric"), bg)).toBeLessThan(3)
    expect(contrast(color("brand-sky"), bg)).toBeLessThan(3)
    expect(contrast(color("action"), bg)).toBeLessThan(3)
  })
})
