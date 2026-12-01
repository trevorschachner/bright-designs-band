import Image from "next/image"

import type { CaptionedShow, Way } from "@/lib/content/services"
import { NewMusicDots } from "./drill-diagram"
import { Button, LINE, MUTED, Rich, ShowImage, showArt } from "./shared"

const CAPTION_LINK = "font-medium text-brand-midnight underline underline-offset-[3px]"

function Captioned({ item, sizes, small = false }: { item: CaptionedShow; sizes: string; small?: boolean }) {
  return (
    <div>
      <ShowImage slug={item.show} sizes={sizes} rounded={small ? "rounded-xl" : "rounded-2xl"} decorative />
      <p className={`mt-2.5 text-sm ${MUTED}`}>
        <Rich text={item.caption} linkClassName={CAPTION_LINK} />
      </p>
    </div>
  )
}

function Fact({ value }: { value: string | string[] }) {
  if (Array.isArray(value))
    return (
      <ul className="list-disc pl-[18px]">
        {value.map((item) => (
          <li key={item} className="my-0.5">
            <Rich text={item} />
          </li>
        ))}
      </ul>
    )
  return <Rich text={value} />
}

/** One music service: what it is, the facts, and example show art. */
export function WayPath({ way }: { way: Way }) {
  const { art } = way
  return (
    <article
      id={way.id}
      className={`grid scroll-mt-24 grid-cols-1 gap-9 border-t py-10 md:py-14 min-[1100px]:grid-cols-2 min-[1100px]:gap-16 ${LINE}`}
    >
      <div>
        <div className="flex flex-wrap items-center gap-4">
          <h3 className="font-heading text-[clamp(30px,3.2vw,44px)] font-bold leading-[1.08] tracking-[-0.03em]">
            {way.name}
          </h3>
          <NewMusicDots filled={way.newMusicDots} label={way.dotsLabel} />
        </div>
        <p className={`mt-3.5 max-w-[46ch] text-[17px] md:text-[19px] ${MUTED}`}>{way.summary}</p>
        <dl className="mt-7">
          {way.facts.map((fact) => (
            <div
              key={fact.label}
              className={`grid grid-cols-1 gap-1 border-t py-3.5 md:grid-cols-[130px_minmax(0,1fr)] md:gap-4 ${LINE}`}
            >
              <dt className="font-heading text-[15px] font-semibold leading-[1.5]">{fact.label}</dt>
              <dd className="text-base leading-[1.55]">
                <Fact value={fact.value} />
              </dd>
            </div>
          ))}
        </dl>
        <div className="mt-7">
          <Button cta={way.cta} tone={way.ctaStyle} />
        </div>
      </div>

      <div>
        {art.main && <Captioned item={art.main} sizes="(min-width: 1100px) 560px, (min-width: 768px) 90vw, 100vw" />}
        {art.row && (
          <div className="mt-4 grid grid-cols-2 gap-3">
            {art.row.map((item) => (
              <Captioned key={item.show} item={item} sizes="(min-width: 1100px) 280px, 45vw" small />
            ))}
          </div>
        )}
        {art.mix && (
          <div role="group" aria-label={art.mix.label} className={`${art.main ? "mt-5" : ""} rounded-2xl bg-[#F3F4F8] p-[18px]`}>
            <div className="grid grid-cols-[1fr_auto_1fr_auto_1fr] items-start gap-1.5 md:gap-2.5">
              {art.mix.items.map((item, i) => {
                const show = showArt(item.show)
                return [
                  i > 0 && (
                    <span
                      key={`plus-${i}`}
                      aria-hidden="true"
                      className={`pt-3 font-heading text-lg font-semibold leading-none md:pt-[22px] md:text-[22px] ${MUTED}`}
                    >
                      +
                    </span>
                  ),
                  <div key={item.show}>
                    <div className="relative aspect-[16/9] overflow-hidden rounded-lg">
                      <Image src={show.image} alt="" fill sizes="(min-width: 1100px) 170px, 30vw" className="object-cover" />
                    </div>
                    <span className={`mt-1.5 block text-[13px] leading-[1.35] ${MUTED}`}>
                      <Rich text={item.caption} linkClassName={CAPTION_LINK} />
                    </span>
                  </div>,
                ]
              })}
            </div>
            <p className={`mt-3 text-sm ${MUTED}`}>{art.mix.note}</p>
          </div>
        )}
      </div>
    </article>
  )
}
