import Link from "next/link"
import { Button } from "@/components/ui/button"
import { Mail } from "lucide-react"
import Image from "next/image"
import type { NavigationItem, FooterGroup } from "@/config/site"

type SiteFooterProps = {
  footer?: { groups: FooterGroup[]; copyright?: string }
  social?: NavigationItem[]
}

const linkClass =
	"inline-block py-2 text-sm text-muted-foreground hover:text-foreground transition-colors rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"

export function SiteFooter({ footer }: SiteFooterProps) {
	return (
		<footer className="bg-background border-t border-border">
			<div className="plus-container py-16">
				<div className="grid grid-cols-2 gap-x-6 gap-y-10 lg:grid-cols-5 lg:gap-12">
					{/* Company/Brand column */}
					<div className="col-span-2">
						<Image
							src="/logos/brightdesignslogo-main.png"
							alt="Bright Designs"
							width={200}
							height={105}
							className="h-10 w-auto mb-4"
						/>
						<p className="plus-body-sm text-muted-foreground mb-6 max-w-sm">
							Student-centered marching band show design: music, drill and full shows. Based in South Carolina.
						</p>
						<Button asChild size="sm">
							<Link href="/contact">
								<Mail className="h-4 w-4" />
								Contact us
							</Link>
						</Button>
					</div>

					{/* Footer links columns */}
					{footer?.groups.map(group => (
						<div key={group.title}>
							<h2 className="font-heading text-base font-semibold text-foreground mb-2">{group.title}</h2>
							<ul>
								{group.links.map(link => (
									<li key={link.href}>
										<Link href={link.href} className={linkClass}>
											{link.label}
										</Link>
									</li>
								))}
							</ul>
						</div>
					))}
				</div>

				{/* Contact info row */}
				<div className="mt-12 pt-6 border-t border-border flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
					<div className="flex flex-wrap items-center gap-x-6">
						<a href="mailto:hello@brightdesigns.band" className={`${linkClass} inline-flex items-center gap-2`}>
							<Mail className="h-4 w-4" aria-hidden="true" />
							hello@brightdesigns.band
						</a>
						<nav aria-label="Legal" className="flex items-center gap-x-6">
							<Link href="/privacy" className={linkClass}>Privacy Policy</Link>
							<Link href="/terms" className={linkClass}>Terms of Use</Link>
						</nav>
					</div>
					<p className="text-xs text-muted-foreground">
						© {new Date().getFullYear()} Bright Designs LLC
					</p>
				</div>
			</div>
		</footer>
	)
}
