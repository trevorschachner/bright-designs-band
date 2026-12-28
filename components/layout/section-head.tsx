import React from "react"

/**
 * The page frame every public page shares with /services: one wide wrap, one
 * section heading style. `SectionHead` puts the heading on the left and a
 * short intro on the right on wide screens.
 */
export const WRAP = "mx-auto max-w-[1240px] px-5 md:px-8"
export const H2 =
  "font-heading text-[clamp(34px,4.2vw,56px)] font-bold leading-[1.08] tracking-[-0.03em] [text-wrap:balance]"
/** A heading one step down from `H2`: a row in a list of sections, or a group inside a section. */
export const H3 = "font-heading text-[clamp(24px,2.4vw,32px)] font-bold leading-[1.08] tracking-[-0.03em]"
/** The intro beside a section heading, and a section's lead paragraph. */
export const LEAD = "text-[17px] md:text-lg text-muted-foreground"

/**
 * One of several short sections listed down a page (FAQ categories, the blog's
 * lists): a rule, the heading on the left and the content on the right.
 */
export function SectionRow({
  id,
  heading,
  children,
}: {
  id: string
  heading: string
  children: React.ReactNode
}) {
  return (
    <section
      aria-labelledby={id}
      className="grid grid-cols-1 gap-x-12 gap-y-3 border-t border-border py-8 md:py-10 md:grid-cols-[minmax(0,1fr)_minmax(0,2fr)]"
    >
      <h2 id={id} className={`${H3} scroll-mt-24 text-balance`}>
        {heading}
      </h2>
      <div>{children}</div>
    </section>
  )
}

export function SectionHead({
  id,
  heading,
  label,
  children,
  rule = false,
  className = "",
}: {
  id: string
  heading: string
  /** The section's short name, shown small above a heading that is a full sentence. */
  label?: string
  children?: React.ReactNode
  /** Draw a rule under the head. Leave it off when the content below starts with its own rule. */
  rule?: boolean
  className?: string
}) {
  return (
    <div
      className={`mb-7 grid grid-cols-1 items-end gap-3 md:mb-10 lg:grid-cols-2 lg:gap-12 ${rule ? "border-b border-border pb-7 md:pb-9" : ""} ${className}`}
    >
      <div>
        {label ? <p className="mb-3 text-sm font-semibold uppercase tracking-[0.12em] text-brand-metal">{label}</p> : null}
        <h2 id={id} className={`${H2} ${label ? "max-w-[24ch]" : "max-w-[20ch]"}`}>
          {heading}
        </h2>
      </div>
      {children ? <div>{children}</div> : null}
    </div>
  )
}
