// The dots graphic for the music paths on /services.

const MIDNIGHT = "#1A244D"

const range = (n: number) => Array.from({ length: n }, (_, i) => i)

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
