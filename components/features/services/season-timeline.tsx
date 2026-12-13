import Link from "next/link"

import type { ServicesContent, TimelineBar, TimelineStop } from "@/lib/content/services"
import { barColumns, barsByStartStop, spansWholeLine } from "@/lib/services-display"
import { FOCUS_DARK } from "./shared"

type Season = ServicesContent["season"]

const BAR_TONES: Record<TimelineBar["tone"], string> = {
  outline: "border-2 border-brand-sky/70 text-white",
  lampshade: "bg-brand-lampshade text-brand-midnight",
  sky: "bg-brand-sky text-brand-midnight",
  white: "bg-white text-brand-midnight",
  deep: "bg-brand-midnight-raised text-white",
}

/** Marker drawn on the line for each stop. */
function StopMarker({ kind, className }: { kind: TimelineStop["kind"]; className: string }) {
  const shape =
    kind === "milestone"
      ? "h-5 w-5 rotate-45 rounded-[3px] bg-brand-electric"
      : kind === "end"
        ? "h-3.5 w-3.5 rounded-full border-2 border-brand-sky bg-brand-sky"
        : "h-3.5 w-3.5 rounded-full border-2 border-white bg-brand-midnight"
  return <span aria-hidden="true" className={`absolute ${shape} ${className}`} />
}

function StopLabel({ stop, large }: { stop: TimelineStop; large: boolean }) {
  const milestone = stop.kind === "milestone"
  return (
    <>
      {stop.kicker && <span className="mb-1 block font-heading text-sm font-semibold text-white">{stop.kicker} </span>}
      <span
        className={`block font-heading font-bold tracking-[-0.02em] ${
          milestone
            ? `text-brand-electric ${large ? "text-[clamp(19px,1.8vw,26px)] leading-[1.05]" : "text-[30px] leading-[1.1]"}`
            : `text-white ${large ? "text-[clamp(14px,1.32vw,19px)] leading-[1.2]" : "text-[22px] leading-[1.2]"}`
        }`}
      >
        {stop.label}
      </span>
    </>
  )
}

/** Wide screens: stops along a line, service bars as a Gantt chart under it. */
function Chart({ season }: { season: Season }) {
  const { stops, bars } = season
  const cols = { gridTemplateColumns: `repeat(${stops.length}, minmax(0, 1fr))` }
  const milestoneCols = stops.flatMap((s, i) => (s.kind === "milestone" ? [i] : []))

  return (
    <div className="hidden min-[1100px]:block">
      <ol
        className="relative grid pt-7 before:absolute before:inset-x-0 before:top-[9px] before:h-0.5 before:bg-white/[.28] before:content-['']"
        style={cols}
      >
        {stops.map((stop) => (
          <li key={stop.id} className="relative pr-3.5">
            <StopMarker
              kind={stop.kind}
              className={stop.kind === "milestone" ? "-left-0.5 -top-[27px]" : "left-0 -top-[25px]"}
            />
            <StopLabel stop={stop} large />
          </li>
        ))}
      </ol>

      <div className="relative mt-12">
        {milestoneCols.map((i) => (
          <span
            key={i}
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 border-l-2 border-dashed border-brand-electric/55"
            style={{ left: `calc(${(i / stops.length) * 100}% + 6px)` }}
          />
        ))}
        <ul aria-label={season.barsLabel} className="relative grid gap-y-2.5" style={cols}>
          {bars.map((bar, row) => {
            const { start, end } = barColumns(stops, bar)
            return (
              <li key={bar.service + row} style={{ gridColumn: `${start} / ${end}`, gridRow: row + 1 }} className="min-w-0">
                <Link
                  href={`#${bar.service}`}
                  className={`${FOCUS_DARK} flex min-w-0 items-center justify-between gap-3 !rounded-xl px-4 py-3 font-heading text-[15px] font-semibold leading-[1.25] transition-transform duration-200 [transition-timing-function:cubic-bezier(.23,1,.32,1)] motion-reduce:transition-none [@media(hover:hover)_and_(pointer:fine)]:hover:-translate-y-0.5 ${BAR_TONES[bar.tone]}`}
                >
                  {bar.label}
                  {bar.note && (
                    <span className="text-right font-sans text-[13px] font-normal leading-[1.3] opacity-[.85]">
                      <span className="sr-only">, </span>
                      {bar.note}
                    </span>
                  )}
                </Link>
              </li>
            )
          })}
        </ul>
      </div>
    </div>
  )
}

/** Narrow screens: the same line stacked vertically, each service under the stop where it starts. */
function Stacked({ season }: { season: Season }) {
  const { stops, bars } = season
  const byStop = barsByStartStop(stops, bars)
  const wholeLine = bars.filter((b) => spansWholeLine(stops, b))

  return (
    <ol className="relative before:absolute before:bottom-2 before:left-2 before:top-2 before:w-0.5 before:bg-white/[.28] before:content-[''] min-[1100px]:hidden">
      {stops.map((stop, i) => {
        const lane = byStop.get(stop.id) ?? []
        const last = i === stops.length - 1
        return [
          <li key={stop.id} className={`relative pl-11 ${last ? "" : "pb-7"}`}>
            <StopMarker kind={stop.kind} className={stop.kind === "milestone" ? "-left-px top-1.5" : "left-px top-1.5"} />
            <StopLabel stop={stop} large={false} />
            {lane.length > 0 && (
              <div className="mt-3 flex flex-wrap gap-2">
                {lane.map((bar) => (
                  <Link
                    key={bar.service}
                    href={`#${bar.service}`}
                    className={`${FOCUS_DARK} !rounded-full px-3.5 py-[7px] font-heading text-sm font-semibold ${BAR_TONES[bar.tone]}`}
                  >
                    {bar.label}
                  </Link>
                ))}
              </div>
            )}
          </li>,
          i === 0 &&
            wholeLine.map((bar) => (
              <li
                key={`note-${bar.service}`}
                className="relative mb-7 ml-11 rounded-[14px] border-2 border-brand-sky/70 px-[18px] py-4 text-[15px] text-white"
              >
                <Link href={`#${bar.service}`} className={`${FOCUS_DARK} font-heading font-semibold underline underline-offset-[3px]`}>
                  {bar.label}
                </Link>{" "}
                {season.wholeLineNote}
              </li>
            )),
        ]
      })}
    </ol>
  )
}

export function SeasonTimeline({ season }: { season: Season }) {
  return (
    <>
      <Chart season={season} />
      <Stacked season={season} />
    </>
  )
}
