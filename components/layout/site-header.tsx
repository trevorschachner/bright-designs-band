"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { useState } from "react"
import { Menu, ArrowRight } from "lucide-react"
import Image from "next/image"
import { Button } from "@/components/ui/button"
import { Sheet, SheetContent, SheetTrigger, SheetTitle } from "@/components/ui/sheet"
import type { NavigationItem, CallToAction } from "@/config/site"

type SiteHeaderProps = {
	brand: { name: string }
	navigation: NavigationItem[]
	resources?: NavigationItem[]
	ctas: { primary?: CallToAction; secondary?: CallToAction }
}

const focusRing = "rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"

export function SiteHeader({ brand, navigation, ctas }: SiteHeaderProps) {
	const pathname = usePathname()
	const [mobileOpen, setMobileOpen] = useState(false)

	const isActive = (href: string) => pathname === href

	return (
		<header className="sticky top-0 z-50 w-full border-b border-border bg-background/80 backdrop-blur-sm">
			<div className="plus-container flex h-16 items-center justify-between">
				<Link href="/" className={`flex items-center gap-3 ${focusRing}`} aria-label={brand.name}>
					<Image
						src="/logos/brightdesignslogo-main.png"
						alt={brand.name}
						width={160}
						height={84}
						priority
						className="h-10 w-auto"
					/>
				</Link>

				<nav aria-label="Main" className="hidden md:flex items-center gap-6">
					{navigation.map(item => (
						<Link
							key={item.href}
							href={item.href}
							aria-current={isActive(item.href) ? "page" : undefined}
							// Every link carries the 2px border so the active one does not sit higher than the rest.
							className={`text-sm font-medium border-b-2 pb-1 pt-[6px] transition-colors ${focusRing} ${isActive(item.href) ? "text-foreground border-primary" : "text-muted-foreground border-transparent hover:text-foreground"}`}
						>
							{item.label}
						</Link>
					))}
				</nav>

				<div className="hidden md:flex items-center gap-2">
					{ctas.secondary && (
						<Button variant="outline" size="sm" asChild>
							<Link href={ctas.secondary.href}>{ctas.secondary.label}</Link>
						</Button>
					)}
					{ctas.primary && (
						<Button variant="default" size="sm" asChild>
							<Link href={ctas.primary.href}>
								{ctas.primary.label}
								{ctas.primary.iconRight && (<ArrowRight className="ml-2 h-4 w-4" />)}
							</Link>
						</Button>
					)}
				</div>

				<Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
					<SheetTrigger asChild>
						<Button variant="ghost" size="icon" className="md:hidden [&_svg]:size-6" aria-label="Open menu">
							<Menu />
						</Button>
					</SheetTrigger>
					<SheetContent side="right" className="w-[min(320px,100vw)] bg-background">
						<SheetTitle className="sr-only">Main menu</SheetTitle>
						<div className="mt-10 grid gap-6">
							<nav aria-label="Main" className="grid gap-1">
								{navigation.map(item => (
									<Link
										key={item.href}
										href={item.href}
										aria-current={isActive(item.href) ? "page" : undefined}
										onClick={() => setMobileOpen(false)}
										className={`rounded-md px-3 py-3 text-base ${focusRing} ${isActive(item.href) ? "bg-muted font-semibold text-foreground" : "font-medium text-foreground hover:bg-muted"}`}
									>
										{item.label}
									</Link>
								))}
							</nav>
							<div className="grid gap-3 border-t border-border pt-6">
								{ctas.secondary && (
									<Button size="lg" className="w-full" asChild>
										<Link href={ctas.secondary.href} onClick={() => setMobileOpen(false)}>{ctas.secondary.label}</Link>
									</Button>
								)}
								{ctas.primary && (
									<Button size="lg" className="w-full" asChild>
										<Link href={ctas.primary.href} onClick={() => setMobileOpen(false)}>
											{ctas.primary.label}
											{ctas.primary.iconRight && (<ArrowRight className="ml-2 h-4 w-4" />)}
										</Link>
									</Button>
								)}
							</div>
						</div>
					</SheetContent>
				</Sheet>
			</div>
		</header>
	)
}
