import type { CSSProperties } from "react"
import type { DrillDiagram as Diagram } from "@/lib/content/services"

// Small drill animations on a 300x170 field: three yard lines and performer
// dots that move the way drill plays back, on counts, with holds between
// moves. Sky dots are winds, white dots are percussion, yellow dots are guard.
//
// Each dot is drawn where it ends up. A moving dot carries the offset back to
// where it starts (--dx/--dy), and the CSS in app/globals.css ("Services drill
// tiles") marches it between the two sets. With reduced motion the animation
// is off and the tile shows the finished form.

const SKY = "#45D4FF"
const ELECTRIC = "#FFD230"
const WHITE = "#FFFFFF"
const MIDNIGHT = "#1A244D"
const CENTER = { x: 150, y: 85 }

type Dot = {
  x: number
  y: number
  color?: string
  /** Where the dot starts, when it moves between two sets. */
  from?: { x: number; y: number }
  /** A move in place: `ripple` swells on a delayed count, `toss` lifts and lands. */
  inPlace?: "ripple" | "toss"
  /** Counts to wait before an in-place move. */
  delay?: number
}

const range = (n: number) => Array.from({ length: n }, (_, i) => i)
const rad = (deg: number) => (deg * Math.PI) / 180

function dotsFor(diagram: Diagram): Dot[] {
  switch (diagram) {
    case "front":
      // A 4x3 block opens into a company front.
      return range(12).map((k) => ({
        x: 40 + 20 * k,
        y: CENTER.y,
        from: { x: 120 + 20 * (k % 4), y: 65 + 20 * Math.floor(k / 4) },
      }))
    case "ripple":
      // The winds ripple through the block while the guard tosses around them.
      return [
        ...range(15).map((i) => ({
          x: 110 + 20 * (i % 5),
          y: 65 + 20 * Math.floor(i / 5),
          inPlace: "ripple" as const,
          delay: (i % 5) + Math.floor(i / 5),
        })),
        ...[200, 170, 140, 40, 10, -20].map((deg, k) => ({
          x: CENTER.x + 95 * Math.cos(rad(deg)),
          y: CENTER.y - 62 * Math.sin(rad(deg)),
          color: ELECTRIC,
          inPlace: "toss" as const,
          delay: k % 3,
        })),
      ]
    case "together":
      // Winds, percussion and guard start apart and arrive as one form.
      return [
        ...range(7).map((k) => ({ x: 60 + 30 * k, y: 55, from: { x: 24 + 14 * (k % 4), y: 22 + 14 * Math.floor(k / 4) } })),
        ...range(5).map((k) => ({
          x: 90 + 30 * k,
          y: 85,
          color: WHITE,
          from: { x: 236 + 14 * (k % 3), y: 128 + 14 * Math.floor(k / 3) },
        })),
        ...range(3).map((k) => ({ x: 120 + 30 * k, y: 115, color: ELECTRIC, from: { x: 248 + 14 * k, y: 24 } })),
      ]
    case "pinwheel":
      // Two crossing lines turn a quarter around the 50. One colour, so the
      // quarter turn lands on the same picture and the loop has no seam.
      return [
        ...range(7).map((k) => ({ x: CENTER.x + 18 * (k - 3), y: CENTER.y })),
        ...range(7)
          .filter((k) => k !== 3)
          .map((k) => ({ x: CENTER.x, y: CENTER.y + 18 * (k - 3) })),
      ]
  }
}

function dotProps(d: Dot): { className?: string; style?: CSSProperties } {
  if (d.from) {
    return {
      className: "drill-marcher",
      style: { "--dx": `${d.from.x - d.x}px`, "--dy": `${d.from.y - d.y}px` } as CSSProperties,
    }
  }
  if (d.inPlace) {
    return { className: `drill-${d.inPlace}`, style: { "--delay": d.delay ?? 0 } as CSSProperties }
  }
  return {}
}

export function DrillDiagram({ diagram }: { diagram: Diagram }) {
  return (
    <svg viewBox="0 0 300 170" aria-hidden="true" focusable="false" className="drill-tile block h-auto w-full">
      <g stroke={WHITE} strokeOpacity=".16" strokeWidth="1.5">
        {[50, 150, 250].map((x) => (
          <line key={x} x1={x} y1="0" x2={x} y2="170" />
        ))}
      </g>
      <g className={diagram === "pinwheel" ? "drill-pinwheel" : undefined}>
        {dotsFor(diagram).map((d, i) => (
          <circle key={i} cx={d.x} cy={d.y} r={5} fill={d.color ?? SKY} {...dotProps(d)} />
        ))}
      </g>
    </svg>
  )
}

/** A drill diagram on a midnight tile with a caption. */
export function DrillTile({
  diagram,
  caption,
  className = "bg-brand-midnight",
}: {
  diagram: Diagram
  caption: string
  className?: string
}) {
  return (
    <figure className={`rounded-2xl p-2.5 ${className}`}>
      <DrillDiagram diagram={diagram} />
      <figcaption className="px-1 pb-0.5 pt-1.5 text-[13px] leading-[1.4] text-white/80">{caption}</figcaption>
    </figure>
  )
}

/**
 * Two rows of six dots: filled for new music, outlined for existing. Shows how
 * much of a path's music is written new for the band.
 */
export function NewMusicDots({ filled, label }: { filled: number; label: string }) {
  return (
    <svg viewBox="0 0 86 34" role="img" aria-label={label} className="h-auto w-[86px] shrink-0">
      {range(2).flatMap((r) =>
        range(6).map((k) => {
          const cx = 8 + 14 * k
          const cy = 9 + 16 * r
          return k < filled ? (
            <circle key={`${r}-${k}`} cx={cx} cy={cy} r="5.5" fill={MIDNIGHT} />
          ) : (
            <circle key={`${r}-${k}`} cx={cx} cy={cy} r="4.75" fill="none" stroke={MIDNIGHT} strokeWidth="1.5" />
          )
        }),
      )}
    </svg>
  )
}
