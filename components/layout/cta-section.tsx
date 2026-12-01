"use client"

import { usePathname } from "next/navigation"
import { Button } from "@/components/ui/button"
import Link from "next/link"
import { FREE_SHOW_PATH } from "@/lib/free-show"

// Pages that close with their own call to action. /contact is the form itself.
const HIDDEN_ON = new Set([FREE_SHOW_PATH, "/contact"])

export function CTASection() {
  const pathname = usePathname()
  if (HIDDEN_ON.has(pathname)) return null

  return (
    <section className="py-20 px-6 bg-brand-midnight rounded-3xl my-4 mx-2 md:mx-4">
      <div className="mx-auto max-w-3xl text-center">
        {/* Brand tagline: keep word for word. */}
        <h2 className="text-4xl md:text-5xl font-heading font-bold mb-6 text-white leading-tight text-balance">
          Give your students a show <span className="text-brand-sky">they deserve to perform.</span>
        </h2>
        <p className="mx-auto max-w-2xl text-lg md:text-xl mb-10 text-white/80 leading-relaxed">
          We write each show around your students: what they play and march well now, and what will stretch them. We pride ourselves on our timeliness and responsiveness. You don&apos;t have to worry about another designer ghosting you.
        </p>
        <Button
          size="lg"
          className="bg-brand-electric text-brand-midnight hover:bg-brand-electric/90 font-semibold text-lg px-8 h-12 focus-visible:ring-white focus-visible:ring-offset-brand-midnight"
          asChild
        >
          <Link href="/contact">Contact us</Link>
        </Button>
      </div>
    </section>
  )
}
