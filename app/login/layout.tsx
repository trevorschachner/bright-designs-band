import type { Metadata } from "next"
import { generateMetadata as buildMetadata } from "@/lib/seo/metadata"

// The sign-in page is for staff: keep it out of search results.
export const metadata: Metadata = buildMetadata({
  title: "Sign in | Bright Designs",
  description: "Staff sign-in for Bright Designs.",
  path: "/login",
  noindex: true,
})

export default function LoginLayout({ children }: { children: React.ReactNode }) {
  return children
}
