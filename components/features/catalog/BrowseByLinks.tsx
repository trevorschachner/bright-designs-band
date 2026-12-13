import Link from "next/link"
import { browseBy } from "@/lib/content/brand"
import { publishedCollections } from "@/lib/services/collections"

const linkClass =
  "inline-block rounded-sm py-1.5 font-medium text-brand-midnight underline underline-offset-4 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"

/**
 * "Browse by" links into the collection pages (small bands, grade, new this
 * season, indoor winds). Only published collections are linked, so a
 * collection that drops below the publish rule never leaves a dead link.
 * Renders nothing when none are published, or when the counts cannot be read:
 * these links are extra, so a database error must not take the page down.
 */
export async function BrowseByLinks({ className = "" }: { className?: string }) {
  const published = new Set((await publishedCollections().catch(() => [])).map((c) => c.slug))
  const links = browseBy.filter((link) => published.has(link.slug))
  if (links.length === 0) return null

  return (
    <nav aria-label="Browse shows by type" className={className}>
      <ul className="flex flex-wrap items-center gap-x-5 gap-y-1 text-base">
        <li className="text-muted-foreground">Browse by:</li>
        {links.map((link) => (
          <li key={link.slug}>
            <Link href={`/collections/${link.slug}`} className={linkClass}>
              {link.label}
            </Link>
          </li>
        ))}
        <li>
          <Link href="/collections" className={linkClass}>
            All collections
          </Link>
        </li>
      </ul>
    </nav>
  )
}
