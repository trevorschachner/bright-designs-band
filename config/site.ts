export type NavigationItem = {
  label: string
  href: string
}

export type CallToAction = {
  label: string
  href: string
  iconRight?: boolean
}

export type FooterGroup = {
  title: string
  links: NavigationItem[]
}

export interface SiteConfig {
  brand: {
    name: string
  }
  navigation: NavigationItem[]
  resources?: NavigationItem[]
  ctas: {
    primary?: CallToAction
    secondary?: CallToAction
  }
  footer?: {
    groups: FooterGroup[]
    copyright?: string
  }
}

export const siteConfig: SiteConfig = {
  brand: {
    name: "Bright Designs Band",
  },
  navigation: [
    { label: "Home", href: "/" },
    { label: "Shows", href: "/shows" },
    { label: "Services", href: "/services" },
    { label: "Blog", href: "/blog" },
    { label: "About", href: "/about" },
  ],
  // resources: [
  //   { label: "Theme Guide", href: "/docs/features/theme-system" },
  //   { label: "API Docs", href: "/docs/api" },
  // ],
  ctas: {
    // The show builder. The header swaps the label for "Your show (n)" once the cart has items.
    primary: { label: "Build a show", href: "/build" },
    secondary: { label: "Contact us", href: "/contact" },
  },
  footer: {
    groups: [
      {
        title: "Company",
        links: [
          { label: "About", href: "/about" },
          { label: "FAQ", href: "/faqs" },
        ],
      },
      {
        title: "Explore",
        links: [
          { label: "Shows", href: "/shows" },
          { label: "Arrangements", href: "/arrangements" },
          { label: "Build a show", href: "/build" },
        ],
      },
      {
        title: "Resources",
        links: [
          { label: "Blog", href: "/blog" },
          { label: "Free Guides", href: "/resources" },
          { label: "Design Guide", href: "/blog/how-to-choose-a-designer" },
          { label: "Success Stories", href: "/blog/case-studies" },
        ],
      },
    ],
    copyright: `© ${new Date().getFullYear()} Bright Designs LLC`,
  },
}

// Export individual properties for backward compatibility
export const brand = siteConfig.brand
export const navigation = siteConfig.navigation
export const resources = siteConfig.resources
export const ctas = siteConfig.ctas
export const footer = siteConfig.footer


