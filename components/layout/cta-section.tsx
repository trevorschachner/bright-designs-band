"use client"

import { usePathname } from "next/navigation"
import { Button } from "@/components/ui/button"
import { brand } from "@/lib/content/brand"
import Link from "next/link"
import { FREE_SHOW_PATH } from "@/lib/free-show"

// Pages that close with their own call to action. /contact is the form itself.
const HIDDEN_ON = new Set([FREE_SHOW_PATH, "/contact"])
const CATALOG_PATHS = ["/shows", "/arrangements", "/collections", "/build"]

export function CTASection() {
  const pathname = usePathname()
  if (HIDDEN_ON.has(pathname)) return null
  // A director on a catalog page is buying a show, so the next step is availability, not a first call.
  const onCatalog = CATALOG_PATHS.some((p) => pathname === p || pathname.startsWith(`${p}/`))

  return (
    <section className="py-14 md:py-20 px-6 bg-brand-midnight rounded-3xl my-4 mx-2 md:mx-4">
      <div className="mx-auto max-w-3xl text-center">
        {/* Brand tagline: keep word for word. */}
        <h2 className="text-4xl md:text-5xl font-heading font-bold mb-6 text-white leading-tight text-balance">
          {brand.tagline}
        </h2>
        <p className="mx-auto max-w-2xl text-lg md:text-xl mb-4 text-white/80 leading-relaxed">
          {brand.timeliness}
        </p>
        <p className="mx-auto max-w-2xl text-base md:text-lg mb-10 text-white/70 leading-relaxed">
          {onCatalog ? brand.catalogNext : brand.firstCall}
        </p>
        <Button
          size="lg"
          className="font-semibold text-lg px-8 h-12 focus-visible:ring-white focus-visible:ring-offset-brand-midnight"
          asChild
        >
          <Link href="/contact">Contact us</Link>
        </Button>
      </div>
    </section>
  )
}
