import Link from "next/link"

import { servicesContent as copy, type Cta } from "@/lib/content/services"
import { fillTemplate, parseInline } from "@/lib/services-display"

// The wrap and the section heading are shared with every other public page.
export { SectionHead, WRAP } from "@/components/layout/section-head"

// Role tokens from DESIGN.md; the contrast of each is checked in lib/__tests__/token-contrast.test.ts.
/** Secondary text on white or the band (`bg-muted/30`). Too light for a full Lampshade panel. */
export const MUTED = "text-muted-foreground"
/** Secondary text on a full Lampshade panel. */
export const ON_LAMPSHADE_MUTED = "text-brand-midnight/80"
export const ON_DARK_MUTED = "text-white/80"
export const LINE = "border-border"
export const FOCUS =
  "rounded-[8px] focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-[3px] focus-visible:outline-brand-midnight"
export const FOCUS_DARK =
  "rounded-[8px] focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-[3px] focus-visible:outline-brand-sky"
/** Renders **emphasis** and [links](href) from the content module. */
export function Rich({
  text,
  emClassName = "font-semibold",
  linkClassName = "font-medium underline underline-offset-[3px]",
  dark = false,
}: {
  text: string
  emClassName?: string
  linkClassName?: string
  dark?: boolean
}) {
  return (
    <>
      {parseInline(text).map((part, i) => {
        if (part.kind === "em")
          return (
            <span key={i} className={emClassName}>
              {part.text}
            </span>
          )
        if (part.kind === "link")
          return (
            <Link key={i} href={part.href} className={`${dark ? FOCUS_DARK : FOCUS} ${linkClassName}`}>
              {part.text}
            </Link>
          )
        return part.text
      })}
    </>
  )
}

type ButtonTone = "primary" | "outline" | "outline-dark"

const BUTTON_TONES: Record<ButtonTone, string> = {
  primary: `${FOCUS} bg-brand-electric text-brand-midnight`,
  outline: `${FOCUS} border-[1.5px] border-border bg-white text-brand-midnight`,
  "outline-dark": `${FOCUS_DARK} border-[1.5px] border-white/40 text-white`,
}

export function Button({ cta, tone, onDark = false }: { cta: Cta; tone: ButtonTone; onDark?: boolean }) {
  const focus = onDark && tone === "primary" ? FOCUS_DARK : ""
  return (
    <Link
      href={cta.href}
      className={`${BUTTON_TONES[tone]} ${focus} inline-flex min-h-12 w-full items-center justify-center rounded-[10px] px-6 font-heading text-base font-semibold transition-transform duration-150 [transition-timing-function:cubic-bezier(.23,1,.32,1)] active:scale-[.97] motion-reduce:transition-none md:w-auto`}
    >
      {cta.label}
    </Link>
  )
}

export function showArt(slug: string) {
  const show = copy.shows[slug]
  if (!show) throw new Error(`Unknown show "${slug}" in lib/content/services.ts`)
  return { ...show, slug, href: `/shows/${slug}`, alt: fillTemplate(copy.showAlt, { title: show.title }) }
}
