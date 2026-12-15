import Image from "next/image"
import Link from "next/link"

import { servicesContent as copy } from "@/lib/content/services"
import { fillTemplate, parseInline } from "@/lib/services-display"

export const MUTED = "text-muted-foreground"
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

export function showArt(slug: keyof typeof copy.shows) {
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
  slug: keyof typeof copy.shows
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
      <Image src={art.image} alt={decorative ? "" : art.alt} fill sizes={sizes} className="object-cover" />
    </Link>
  )
}
