import type { ServicesContent } from "@/lib/content/services"

// A fanned stack of the four deliveries: drill chart, audio, a part, a score.
// Purely decorative; the list beside it carries the content.

const DRILL_DOTS: [number, number][] = [
  [18, 30], [26, 38], [34, 46], [42, 54], [50, 46], [58, 38], [66, 30],
  [30, 66], [40, 70], [50, 72], [60, 70], [70, 66],
]
const WAVE = [30, 55, 40, 80, 65, 95, 50, 70, 35, 85, 60, 100, 75, 45, 90, 55, 30, 65, 40, 20]

/** Five-line staves repeated down the page. */
const STAVES = {
  backgroundImage:
    "repeating-linear-gradient(180deg,#9AA2BC 0 1px,transparent 1px 8px,#9AA2BC 8px 9px,transparent 9px 16px,#9AA2BC 16px 17px,transparent 17px 24px,#9AA2BC 24px 25px,transparent 25px 32px,#9AA2BC 32px 33px,transparent 33px 56px)",
}

const SHEET =
  "absolute aspect-[8.5/11] w-[58%] overflow-hidden rounded-[10px] p-4 shadow-[0_18px_40px_-18px_rgba(26,36,77,.45)] min-[421px]:p-[22px]"
const SIDE_TAG =
  "absolute right-4 top-5 font-heading text-base font-semibold [writing-mode:vertical-rl]"

function SheetTitle({ title, subtitle, className = "" }: { title: string; subtitle: string; className?: string }) {
  return (
    <div className={`font-heading text-lg font-bold tracking-[-0.02em] ${className}`}>
      {title}
      <small className="block font-sans text-xs font-normal tracking-normal text-brand-metal">{subtitle}</small>
    </div>
  )
}

export function InboxPacket({ packet }: { packet: ServicesContent["inbox"]["packet"] }) {
  return (
    <div
      aria-hidden="true"
      className="relative mx-auto h-[360px] w-full max-w-[520px] min-[421px]:h-[440px] md:h-[600px] min-[1100px]:max-w-none"
    >
      <div className={`${SHEET} left-[42%] top-0 rotate-[8deg] bg-brand-turf text-white`}>
        <div
          className="absolute bottom-16 left-[22px] right-14 top-[22px] border-2 border-white/70"
          style={{
            backgroundImage:
              "repeating-linear-gradient(90deg,transparent 0 calc(10% - 1px),rgba(255,255,255,.45) calc(10% - 1px) 10%)",
          }}
        >
          {DRILL_DOTS.map(([left, top], i) => (
            <i key={i} className="absolute h-[9px] w-[9px] rounded-full bg-brand-electric" style={{ left: `${left}%`, top: `${top}%` }} />
          ))}
        </div>
        <div className={SIDE_TAG}>{packet.drill}</div>
      </div>

      <div className={`${SHEET} left-[28%] top-[30px] rotate-[3deg] bg-brand-midnight text-white`}>
        <div className="absolute left-[22px] right-[22px] top-[38%] hidden h-[120px] items-center gap-[3px] min-[421px]:flex">
          {WAVE.map((h, i) => (
            <i key={i} className="flex-1 rounded-sm bg-brand-sky" style={{ height: `${h}%` }} />
          ))}
        </div>
        <div className={SIDE_TAG}>{packet.audio}</div>
      </div>

      <div className={`${SHEET} left-[14%] top-14 -rotate-3 border border-[#E1DCC8] bg-[#FBF8EF] text-brand-midnight`}>
        <SheetTitle title={packet.parts.title} subtitle={packet.parts.subtitle} className="invisible min-[421px]:visible" />
        <div className="absolute inset-x-[22px] bottom-[70px] top-16 opacity-80" style={STAVES} />
        <div className={SIDE_TAG}>{packet.parts.tag}</div>
      </div>

      <div className={`${SHEET} left-0 top-[84px] -rotate-[8deg] border border-[#E1E4EC] bg-white text-brand-midnight`}>
        <SheetTitle title={packet.score.title} subtitle={packet.score.subtitle} />
        <div className="absolute inset-x-[22px] bottom-[70px] top-16" style={STAVES} />
        <div className="absolute bottom-[18px] left-4 font-heading text-[15px] font-semibold min-[421px]:left-[22px]">
          <small className="mb-0.5 block font-sans text-xs font-normal opacity-75">{packet.score.kicker}</small>
          {packet.score.tag}
        </div>
      </div>
    </div>
  )
}
