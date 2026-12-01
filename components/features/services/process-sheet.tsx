import Link from "next/link"

import type { ServicesContent } from "@/lib/content/services"
import { FOCUS, LINE, MUTED, Rich, SKY_INK } from "./shared"

/** The six steps as a table on wide screens, stacked rows on phones. */
export function ProcessSheet({ process }: { process: ServicesContent["process"] }) {
  const cell = `md:border-t md:px-6 md:py-5 md:align-top ${LINE}`
  return (
    <div className="overflow-hidden rounded-2xl border-2 border-brand-midnight">
      <table className="w-full border-collapse tabular-nums max-md:block">
        <thead className="max-md:hidden">
          <tr>
            {[process.columns.step, process.columns.what, process.columns.get].map((label) => (
              <th
                key={label}
                scope="col"
                className="bg-brand-midnight px-6 py-3.5 text-left font-heading text-sm font-semibold leading-[1.3] text-white"
              >
                {label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="max-md:block">
          {process.steps.map((step, i) => (
            <tr key={step.name} className={`max-md:block max-md:px-5 max-md:py-[18px] ${i > 0 ? `max-md:border-t ${LINE}` : ""}`}>
              <th
                scope="row"
                className={`${cell} text-left font-heading text-[19px] font-semibold leading-[1.3] tracking-[-0.015em] max-md:block md:w-[26%]`}
              >
                <span className={`inline-block min-w-8 font-bold ${SKY_INK}`}>{i + 1}</span>
                <span className="sr-only">. </span>
                {step.name}
              </th>
              <td className={`${cell} text-base max-md:mt-1.5 max-md:block`}>{step.what}</td>
              <td className={`${cell} text-[15px] md:w-[32%] md:text-base max-md:mt-1.5 max-md:block ${MUTED}`}>
                <span className="mb-0.5 block font-semibold text-brand-midnight md:hidden">{process.getPrefix}</span>
                <Rich text={step.get} linkClassName="font-medium text-brand-midnight underline underline-offset-[3px]" />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <div className="flex flex-wrap justify-between gap-x-6 gap-y-3 border-t-2 border-brand-midnight px-5 py-4 text-base md:px-6">
        <span>{process.footer.label}</span>
        <span>
          {process.footer.links.map((link, i) => (
            <span key={link.href}>
              {i > 0 && <span aria-hidden="true"> · </span>}
              <Link href={link.href} className={`${FOCUS} font-medium underline underline-offset-[3px]`}>
                {link.label}
              </Link>
            </span>
          ))}
        </span>
      </div>
    </div>
  )
}
