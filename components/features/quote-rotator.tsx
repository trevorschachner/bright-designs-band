"use client"

import { useEffect, useState } from "react"
import { ChevronLeft, ChevronRight, Pause, Play } from "lucide-react"

export type RotatingQuote = {
  text: string
  author: string
  /** "Director of Bands, Dreher High School, SC" */
  credit: string
}

const INTERVAL_MS = 9000
const BUTTON =
  "grid size-11 place-items-center rounded-full border border-white/30 transition-colors hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"

/**
 * The large quote on /about, rotating through several directors. Every quote is in the
 * HTML and stacked in one grid cell, so the block keeps the height of the longest one.
 * It advances on its own until the reader pauses it, uses the arrows, hovers or tabs in,
 * and never on its own when the reader has asked for reduced motion.
 */
export function QuoteRotator({ quotes }: { quotes: RotatingQuote[] }) {
  const [index, setIndex] = useState(0)
  const [playing, setPlaying] = useState(true)
  const [held, setHeld] = useState(false)

  useEffect(() => {
    if (!playing || held || quotes.length < 2) return
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return
    const timer = window.setInterval(() => setIndex((i) => (i + 1) % quotes.length), INTERVAL_MS)
    return () => window.clearInterval(timer)
  }, [playing, held, quotes.length])

  const step = (by: number) => {
    setPlaying(false)
    setIndex((i) => (i + by + quotes.length) % quotes.length)
  }

  return (
    <div
      role="group"
      aria-roledescription="carousel"
      aria-label="What directors say"
      onMouseEnter={() => setHeld(true)}
      onMouseLeave={() => setHeld(false)}
      onFocus={() => setHeld(true)}
      onBlur={() => setHeld(false)}
    >
      {quotes.length > 1 && (
        <div className="mb-10 flex items-center gap-3">
          <button type="button" className={BUTTON} onClick={() => step(-1)} aria-label="Previous quote">
            <ChevronLeft className="size-5" aria-hidden />
          </button>
          <button type="button" className={BUTTON} onClick={() => step(1)} aria-label="Next quote">
            <ChevronRight className="size-5" aria-hidden />
          </button>
          <button
            type="button"
            className={BUTTON}
            onClick={() => setPlaying((p) => !p)}
            aria-label={playing ? "Pause the quotes" : "Play the quotes"}
          >
            {playing ? <Pause className="size-4" aria-hidden /> : <Play className="size-4" aria-hidden />}
          </button>
          <span className="ml-2 text-sm tabular-nums text-white/70">
            {index + 1} of {quotes.length}
          </span>
        </div>
      )}
      <div className="grid" aria-live={playing ? "off" : "polite"}>
        {quotes.map((quote, i) => (
          <figure
            key={quote.author}
            aria-hidden={i !== index}
            className={`col-start-1 row-start-1 transition-opacity duration-500 motion-reduce:transition-none ${
              i === index ? "opacity-100" : "pointer-events-none opacity-0"
            }`}
          >
            <blockquote className="max-w-[30ch] font-heading text-[clamp(28px,3.4vw,48px)] font-semibold leading-[1.2] tracking-[-0.025em]">
              &ldquo;{quote.text}&rdquo;
            </blockquote>
            <figcaption className="mt-8 text-base">
              <span className="block font-heading text-[19px] font-semibold">{quote.author}</span>
              {quote.credit}
            </figcaption>
          </figure>
        ))}
      </div>
    </div>
  )
}
