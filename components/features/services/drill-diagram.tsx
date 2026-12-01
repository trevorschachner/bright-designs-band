import type { DrillDiagram as Diagram } from "@/lib/content/services"

// Small drill charts drawn on a 300×170 field: yard lines, hash marks and
// performer dots. Sky dots are winds, yellow dots are guard or a soloist.

const SKY = "#45D4FF"
const ELECTRIC = "#FFD230"
const MIDNIGHT = "#1A244D"

type Dot = { x: number; y: number; color?: string; r?: number; ring?: boolean }

const range = (n: number) => Array.from({ length: n }, (_, i) => i)
const rad = (deg: number) => (deg * Math.PI) / 180

function dotsFor(diagram: Diagram): Dot[] {
  switch (diagram) {
    case "arc":
      // Hornline arc: 12 performers from 130° to 53°.
      return range(12).map((k) => {
        const a = rad(130 - 7 * k)
        return { x: 150 + 140 * Math.cos(a), y: 250 - 140 * Math.sin(a) }
      })
    case "diagonal":
      return [
        ...range(8).map((k) => ({ x: 40 + 16 * k, y: 30 + 11 * k, ring: true })),
        ...range(8).map((k) => ({ x: 38 + 32 * k, y: 138 })),
      ]
    case "choreo":
      return [
        ...range(15).map((i) => ({ x: 110 + 20 * (i % 5), y: 70 + 20 * Math.floor(i / 5) })),
        ...[200, 170, 140, 40, 10, -20].map((deg) => ({
          x: 150 + 95 * Math.cos(rad(deg)),
          y: 95 - 62 * Math.sin(rad(deg)),
          color: ELECTRIC,
        })),
      ]
    case "leader":
      return [
        ...range(14).map((i) => ({ x: 60 + 30 * (i % 7), y: 40 + 24 * Math.floor(i / 7) })),
        { x: 150, y: 138, color: ELECTRIC, r: 8 },
      ]
    case "judge":
      return range(18).map((i) => ({ x: 105 + 18 * (i % 6), y: 60 + 18 * Math.floor(i / 6) }))
  }
}

/** Hash marks every 20 units, skipping the yard lines at 50, 150 and 250. */
const HASHES = range(15)
  .map((k) => 10 + 20 * k)
  .filter((x) => (x - 50) % 100 !== 0)

export function DrillDiagram({ diagram }: { diagram: Diagram }) {
  return (
    <svg viewBox="0 0 300 170" aria-hidden="true" focusable="false" className="block h-auto w-full">
      <g stroke="#fff" strokeOpacity=".3" strokeWidth="1.5">
        {[50, 150, 250].map((x) => (
          <line key={x} x1={x} y1="0" x2={x} y2="170" />
        ))}
      </g>
      <g stroke="#fff" strokeOpacity=".25" strokeWidth="1.5">
        {HASHES.map((x) => (
          <g key={x}>
            <line x1={x} y1="58" x2={x} y2="66" />
            <line x1={x} y1="112" x2={x} y2="120" />
          </g>
        ))}
      </g>
      {dotsFor(diagram).map((d, i) =>
        d.ring ? (
          <circle key={i} cx={d.x} cy={d.y} r={6} fill="none" stroke="#fff" strokeOpacity=".55" strokeWidth="1.5" />
        ) : (
          <circle key={i} cx={d.x} cy={d.y} r={d.r ?? 6} fill={d.color ?? SKY} />
        ),
      )}
      {diagram === "judge" && (
        <>
          {/* The press box, with a dashed sight line to the band. */}
          <rect x="128" y="140" width="44" height="26" rx="4" fill={MIDNIGHT} stroke={ELECTRIC} strokeWidth="2" />
          <circle cx="150" cy="153" r="5" fill={ELECTRIC} />
          <path d="M150 138 L150 106" stroke={ELECTRIC} strokeWidth="1.5" strokeDasharray="3 4" />
        </>
      )}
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
      <figcaption className="px-1 pb-0.5 pt-1.5 text-[13px] leading-[1.4] text-[#C9CEE0]">{caption}</figcaption>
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
