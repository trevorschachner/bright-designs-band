import React from "react"

import { WRAP } from "./section-head"

/** The display heading /services opens with. Use it for a page's only h1. */
export const H1_DISPLAY =
  "font-heading text-[clamp(44px,7.2vw,96px)] font-bold leading-[1.02] tracking-[-0.04em] text-brand-midnight [text-wrap:balance]"
/** The same heading one step down, for long titles (articles, collections). */
export const H1_TITLE =
  "font-heading text-[clamp(36px,5vw,64px)] font-bold leading-[1.05] tracking-[-0.035em] text-brand-midnight [text-wrap:balance]"
/** The lead paragraph under the h1. */
export const HERO_LEAD = "text-lg leading-relaxed md:text-[21px] text-muted-foreground text-pretty"

type PageHeroProps = {
  title: React.ReactNode
  subtitle?: React.ReactNode
  /** "display" for short page names, "title" for long ones (articles, collections). */
  size?: "display" | "title"
  /** Breadcrumbs or article details, above the heading. */
  above?: React.ReactNode
  id?: string
  className?: string
  /** Let a longer display heading run wider before it wraps. */
  wide?: boolean
  /** Buttons, to the right of the lead on wide screens. */
  children?: React.ReactNode
}

/**
 * How every public page opens, matching /services: a left-aligned display
 * heading in Midnight, a lead paragraph under it, and optional buttons.
 */
export function PageHero({ title, subtitle, size = "display", wide = false, above, id, className, children }: PageHeroProps) {
  const display = size === "display"
  return (
    <section
      id={id}
      className={`bg-white py-10 ${display ? "md:py-20" : "md:py-14"} ${className ?? ""}`}
      style={HERO_GRID_STYLE}
    >
      <div className={WRAP}>
        {above ? <div className="mb-5">{above}</div> : null}
        <h1 className={display ? `${H1_DISPLAY} ${wide ? "max-w-[20ch]" : "max-w-[18ch]"}` : `${H1_TITLE} max-w-[22ch]`}>{title}</h1>
        {subtitle || children ? (
          <div
            className={`${display ? "mt-6 md:mt-8" : "mt-6"} grid grid-cols-1 items-end gap-5 lg:grid-cols-[minmax(0,1fr)_auto] lg:gap-10`}
          >
            {subtitle ? <p className={`max-w-[56ch] ${HERO_LEAD}`}>{subtitle}</p> : <span />}
            {children ? <div className="flex flex-wrap gap-3">{children}</div> : null}
          </div>
        ) : null}
      </div>
    </section>
  )
}

export default PageHero
