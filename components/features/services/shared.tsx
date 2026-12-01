import Image from "next/image"
import Link from "next/link"

import { servicesContent as copy, type Cta } from "@/lib/content/services"
import { fillTemplate, parseInline } from "@/lib/services-display"

// Tones measured against their backgrounds:
// #4A5170 on white ~8:1, on lampshade ~6.6:1; #C9CEE0 on midnight ~10:1;
// #007A9E on white ~4.9:1 (small text); #0086AD on white ~4.2:1 (display text only).
export const MUTED = "text-[#4A5170]"
export const ON_DARK_MUTED = "text-[#C9CEE0]"
export const SKY_INK = "text-[#007A9E]"
export const SKY_DISPLAY = "text-[#0086AD]"
export const LINE = "border-[#E6E8EF]"
export const WRAP = "mx-auto max-w-[1240px] px-5 md:px-8"
export const PANEL = "mx-2 rounded-[20px] bg-brand-midnight text-white md:mx-4 md:rounded-3xl"
export const FOCUS =
  "rounded-[8px] focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-[3px] focus-visible:outline-brand-midnight"
export const FOCUS_DARK =
  "rounded-[8px] focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-[3px] focus-visible:outline-brand-sky"
/** Zoom on hover for pointer devices only; still under reduced motion. */
export const HOVER_ZOOM =
  "transition-transform duration-300 [transition-timing-function:cubic-bezier(.23,1,.32,1)] motion-reduce:transition-none [@media(hover:hover)_and_(pointer:fine)]:group-hover:scale-[1.03]"
export const H2 =
  "font-heading text-[clamp(34px,4.2vw,56px)] font-bold leading-[1.08] tracking-[-0.03em] [text-wrap:balance]"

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
  outline: `${FOCUS} border-[1.5px] border-[#D5D9E4] bg-white text-brand-midnight`,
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

/** A 16:9 show image linking to the show page. */
export function ShowImage({
  slug,
  sizes,
  rounded = "rounded-2xl",
  decorative = false,
}: {
  slug: string
  sizes: string
  rounded?: string
  /** The caption next to it links to the same show, so keep the image out of the tab order. */
  decorative?: boolean
}) {
  const art = showArt(slug)
  return (
    <Link
      href={art.href}
      tabIndex={decorative ? -1 : undefined}
      aria-hidden={decorative || undefined}
      className={`${FOCUS} group relative block aspect-[16/9] overflow-hidden bg-brand-midnight ${rounded}`}
    >
      <Image src={art.image} alt={decorative ? "" : art.alt} fill sizes={sizes} className={`object-cover ${HOVER_ZOOM}`} />
    </Link>
  )
}

/** Section heading with its intro to the right on wide screens. */
export function SectionHead({
  id,
  heading,
  children,
  className = "",
}: {
  id: string
  heading: string
  children: React.ReactNode
  className?: string
}) {
  return (
    <div
      className={`mb-9 grid grid-cols-1 items-end gap-5 md:mb-14 min-[1100px]:grid-cols-[minmax(0,1fr)_minmax(0,440px)] min-[1100px]:gap-12 ${className}`}
    >
      <h2 id={id} className={`${H2} max-w-[14ch]`}>
        {heading}
      </h2>
      <div>{children}</div>
    </div>
  )
}
