import type React from "react"
import type { Metadata } from "next"
import { Poppins } from "next/font/google"
import "./globals.css"
import { SiteHeader } from "@/components/layout/site-header"
import { SiteFooter } from "@/components/layout/site-footer"
import { CTASection } from "@/components/layout/cta-section"
import { brand, navigation, resources, ctas, footer } from "@/config/site"
import { generateMetadata, defaultSEOConfig } from "@/lib/seo/metadata"
import { JsonLd } from "@/components/features/seo/JsonLd"
import { organizationSchema, localBusinessSchema, marchingBandSchemas } from "@/lib/seo/structured-data"
import { GlobalAudioPlayerBar } from "@/components/features/global-audio-player-bar"
import { PageTrailRecorder } from "@/components/layout/page-trail-recorder"
import { AudioProvider } from "@/components/features/audio/AudioProvider"

import { GlobalBackground } from "@/components/ui/global-background"
import { getPublicSiteUrl } from "@/lib/env"
import { Toaster } from "@/components/ui/toaster"

const poppins = Poppins({
  subsets: ["latin"],
  // Every weight the site uses: 400 (body), 500 (font-medium), 600
  // (font-semibold), 700 (font-bold, and <strong> and prose headings, which
  // ask for 800 and get the nearest, 700). Body text was 300, which read thin
  // at 14px. One instance on purpose: next/font gives each instance its own
  // generated family name, and next/font has no per-weight preload, so every
  // weight listed here preloads.
  weight: ["400", "500", "600", "700"],
  variable: "--font-poppins",
  display: "swap",
})

// Remove display/serif fonts for cleaner startup feel

// Enhanced SEO metadata using our new system
export const metadata: Metadata = generateMetadata({ ...defaultSEOConfig })

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en">
      <head>
        {/* Robots tags come from each page's metadata (lib/seo/metadata.ts), never from here:
            a hardcoded index,follow would sit beside a page's noindex. */}
        <meta name="theme-color" content="#1A244D" />
        <meta name="msapplication-TileColor" content="#1A244D" />
        
        {/* Favicon and app icons */}
        <link rel="icon" href="/logos/favicon.ico" sizes="any" />
        <link rel="icon" href="/logos/favicon-32x32.png" type="image/png" sizes="32x32" />
        <link rel="icon" href="/logos/favicon-16x16.png" type="image/png" sizes="16x16" />
        <link rel="apple-touch-icon" href="/logos/apple-touch-icon.png" />
        <link rel="manifest" href="/logos/manifest.json" />
      </head>
      <body suppressHydrationWarning className={`${poppins.variable} font-sans`}>
        {/* Organization, WebSite and business structured data */}
        <JsonLd data={[organizationSchema, marchingBandSchemas.website, localBusinessSchema]} />
        
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[200] focus:rounded-md focus:bg-background focus:px-4 focus:py-2 focus:text-sm focus:font-medium focus:text-foreground focus:shadow-lg focus:outline-none focus:ring-2 focus:ring-ring"
        >
          Skip to content
        </a>
        <GlobalBackground />
        <PageTrailRecorder />
        <AudioProvider>
          <SiteHeader brand={brand} navigation={navigation} resources={resources} ctas={ctas} />
          <main id="main" tabIndex={-1} className="focus:outline-none">{children}</main>
          <CTASection />
          <SiteFooter footer={footer} />
          <GlobalAudioPlayerBar />
        </AudioProvider>
        <Toaster />
      </body>
    </html>
  )
}
