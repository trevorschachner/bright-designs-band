import Image from "next/image"
import Link from "next/link"

import { FOCUS_DARK, HOVER_ZOOM, showArt } from "./shared"

/**
 * Show art in a staggered four-column wall (two columns and eight shows on
 * phones). Titles appear on hover or focus; the alt text names each show.
 */
export function PosterWall({ slugs }: { slugs: string[] }) {
  return (
    <ul className="mx-2 mt-10 grid grid-cols-2 gap-2 pb-2.5 md:mx-2.5 md:mt-16 md:grid-cols-4 md:gap-2.5">
      {slugs.map((slug, i) => {
        const art = showArt(slug)
        const offset = i % 4 === 1 ? "md:translate-y-7" : i % 4 === 3 ? "md:-translate-y-5" : ""
        return (
          <li key={slug} className={`${offset} ${i >= 8 ? "max-md:hidden" : ""}`}>
            <Link
              href={art.href}
              className={`${FOCUS_DARK} group relative block aspect-[16/9] overflow-hidden !rounded-[14px] bg-brand-midnight-raised`}
            >
              <Image src={art.image} alt={art.alt} fill sizes="(min-width: 768px) 25vw, 50vw" className={`object-cover ${HOVER_ZOOM}`} />
              <span
                aria-hidden="true"
                className="absolute inset-x-0 bottom-0 bg-gradient-to-b from-transparent to-[rgba(10,14,32,.85)] px-3.5 pb-2.5 pt-6 font-heading text-sm font-semibold text-white opacity-0 transition-opacity duration-200 group-hover:opacity-100 group-focus-visible:opacity-100"
              >
                {art.title}
              </span>
            </Link>
          </li>
        )
      })}
    </ul>
  )
}
