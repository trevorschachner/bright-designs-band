import type { Metadata } from "next"
import { generateMetadata as buildMetadata } from "@/lib/seo/metadata"

// The sign-in steps are for staff: keep it out of search results.
export const metadata: Metadata = buildMetadata({
  title: "Sign in | Bright Designs",
  description: "Staff sign-in for Bright Designs.",
  path: "/auth",
  noindex: true,
})

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return children
}
