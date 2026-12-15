import Link from "next/link"
import { Button } from "@/components/ui/button"
import { Mail, Youtube, Instagram, Facebook, Linkedin } from "lucide-react"
import Image from "next/image"
import type { FooterGroup } from "@/config/site"
import { SOCIAL_PROFILES } from "@/lib/seo/social"
import { brand } from "@/lib/content/brand"

type SiteFooterProps = {
  footer?: { groups: FooterGroup[]; copyright?: string }
}

// Official profiles live in lib/seo/social.ts; an empty URL there means no icon here.
const SOCIAL_ICONS = [
	{ key: "youtube", name: "YouTube", Icon: Youtube },
	{ key: "instagram", name: "Instagram", Icon: Instagram },
	{ key: "facebook", name: "Facebook", Icon: Facebook },
	{ key: "linkedin", name: "LinkedIn", Icon: Linkedin },
] as const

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
							{brand.idea}. We write music, drill and choreography, and every show in our catalog is for sale. Based in {brand.location}.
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
					<div className="flex flex-wrap items-center gap-x-4 gap-y-2">
						<ul className="-ml-2.5 flex items-center sm:ml-0" aria-label="Social media">
							{SOCIAL_ICONS.filter(({ key }) => SOCIAL_PROFILES[key].trim()).map(({ key, name, Icon }) => (
								<li key={key}>
									<a
										href={SOCIAL_PROFILES[key]}
										target="_blank"
										rel="noopener noreferrer"
										aria-label={`Bright Designs on ${name}`}
										className="flex h-10 w-10 items-center justify-center rounded-md text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
									>
										<Icon className="h-5 w-5" aria-hidden="true" strokeWidth={1.75} />
									</a>
								</li>
							))}
						</ul>
						<p className="text-xs text-muted-foreground">
							© {new Date().getFullYear()} Bright Designs LLC
						</p>
					</div>
				</div>
			</div>
		</footer>
	)
}
