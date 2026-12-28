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
    name: "Bright Designs",
  },
  navigation: [
    { label: "Show catalog", href: "/shows" },
    { label: "Services", href: "/services" },
    { label: "Process", href: "/process" },
    { label: "About", href: "/about" },
    { label: "Blog", href: "/blog" },
    { label: "FAQs", href: "/faqs" },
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
          { label: "Services", href: "/services" },
          { label: "Design process", href: "/process" },
          { label: "FAQs", href: "/faqs" },
        ],
      },
      {
        title: "Music",
        links: [
          { label: "Show catalog", href: "/shows" },
          { label: "Shows by grade and theme", href: "/collections" },
          { label: "Arrangements", href: "/arrangements" },
          { label: "Build a show", href: "/build" },
        ],
      },
      {
        title: "Resources",
        links: [
          { label: "Blog", href: "/blog" },
          { label: "Guides and downloads", href: "/resources" },
          { label: "Choosing a designer", href: "/blog/how-to-choose-a-designer" },
          { label: "Case studies", href: "/blog/case-studies" },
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


