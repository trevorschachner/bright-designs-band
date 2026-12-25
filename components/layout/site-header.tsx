"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { useState } from "react"
import { Menu, ArrowRight } from "lucide-react"
import Image from "next/image"
import { Button } from "@/components/ui/button"
import { Sheet, SheetContent, SheetTrigger, SheetTitle } from "@/components/ui/sheet"
import type { NavigationItem, CallToAction } from "@/config/site"
import { useCart } from "@/lib/build/use-cart"
import { SearchButton } from "@/components/features/search/SearchButton"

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

	// The show builder's button counts what is in the cart: "Your show (3)".
	// The cart is empty on the server and the first render, so the label only
	// ever changes after hydration.
	const inShow = useCart().lines.length
	const primary =
		ctas.primary && ctas.primary.href === "/build" && inShow > 0
			? { ...ctas.primary, label: `Your show (${inShow})` }
			: ctas.primary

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
							className={`text-sm font-medium border-b-2 pb-1 pt-[6px] transition-colors ${focusRing} ${isActive(item.href) ? "text-foreground border-action" : "text-muted-foreground border-transparent hover:text-foreground"}`}
						>
							{item.label}
						</Link>
					))}
				</nav>

				<div className="hidden md:flex items-center gap-2">
					<SearchButton className="h-10 w-10 [&_svg]:size-5" />
					{ctas.secondary && (
						<Button variant="outline" size="sm" asChild>
							<Link href={ctas.secondary.href}>{ctas.secondary.label}</Link>
						</Button>
					)}
					{primary && (
						// Midnight, not yellow: each page keeps its one yellow button for its own action.
						<Button variant="secondary" size="sm" asChild>
							<Link href={primary.href}>
								{primary.label}
								{primary.iconRight && (<ArrowRight className="ml-2 h-4 w-4" />)}
							</Link>
						</Button>
					)}
				</div>

				{/* Phones: the build stays one tap away once it has something in it. */}
				{primary && inShow > 0 && (
					<Button variant="secondary" size="sm" asChild className="ml-auto mr-1 md:hidden">
						<Link href={primary.href}>{primary.label}</Link>
					</Button>
				)}

				{/* Phones: search sits beside the menu. With nothing in the cart it takes the right edge. */}
				<div className={`md:hidden ${primary && inShow > 0 ? "" : "ml-auto"}`}>
					<SearchButton shortcuts={false} className="h-11 w-11 [&_svg]:size-6" />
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
								{primary && (
									<Button size="lg" variant="secondary" className="w-full" asChild>
										<Link href={primary.href} onClick={() => setMobileOpen(false)}>
											{primary.label}
											{primary.iconRight && (<ArrowRight className="ml-2 h-4 w-4" />)}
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
