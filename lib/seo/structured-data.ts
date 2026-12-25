/**
 * Schema.org JSON-LD builders. Rendered by components/features/seo/JsonLd.tsx.
 *
 * Business rule: every show and arrangement is for sale, but pricing is quoted
 * per program. No schema here ever publishes a price, price range or currency.
 */

import { getPublicSiteUrl } from '@/lib/env'
import { socialProfileUrls } from './social'
import type { Faq } from '@/lib/content/faqs'
import { brand, serviceGroups, services } from '@/lib/content/brand'
import type { PublicPiece } from '@/lib/pieces/credits'
import { youTubeVideoId } from '@/lib/youtube'

type Schema = Record<string, unknown>

/** The site origin (no trailing slash), from NEXT_PUBLIC_SITE_URL. */
export function siteUrl(): string {
  return getPublicSiteUrl().replace(/\/+$/, '')
}

/** A site path (or an absolute URL) to an absolute URL. */
export function absoluteUrl(pathOrUrl: string): string {
  if (/^https?:\/\//.test(pathOrUrl)) return pathOrUrl
  return `${siteUrl()}${pathOrUrl.startsWith('/') ? '' : '/'}${pathOrUrl}`
}

const ORGANIZATION_NAME = brand.name
const CONTACT_EMAIL = brand.email

/** Stable node id, so other schemas can point at the Organization. */
export const organizationId = () => `${siteUrl()}/#organization`

/** A reference to the Organization node, for brand / creator / publisher. */
export const organizationRef = (): Schema => ({
  '@type': 'Organization',
  '@id': organizationId(),
  name: ORGANIZATION_NAME,
  url: siteUrl(),
})

export const FOUNDERS = [
  { name: 'Trevor Schachner', jobTitle: 'Music and Visual Designer' },
  { name: 'Brighton Barrineau', jobTitle: 'Music and Visual Designer' },
  { name: 'Ryan Wilhite', jobTitle: 'Program Coordinator' },
] as const

/** The states most of our bands are in (lib/data/clients.ts), then the country: we write for bands anywhere in it. */
const AREA_SERVED: Schema[] = [
  { '@type': 'State', name: 'South Carolina' },
  { '@type': 'State', name: 'Georgia' },
  { '@type': 'State', name: 'North Carolina' },
  { '@type': 'Country', name: 'United States' },
]

/** Who the services are for. */
const AUDIENCE: Schema = {
  '@type': 'Audience',
  audienceType: ['Band directors', 'High school marching bands', 'Competitive marching bands', 'Indoor winds ensembles'],
}

/**
 * The Organization. `sameAs` lists only the profiles filled in
 * lib/seo/social.ts; it is left out entirely while none are.
 */
export function createOrganizationSchema(profiles?: Record<string, string>): Schema {
  const sameAs = socialProfileUrls(profiles)
  return {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    '@id': organizationId(),
    name: ORGANIZATION_NAME,
    legalName: brand.legalName,
    alternateName: brand.alternateName,
    slogan: brand.tagline,
    description: brand.short,
    url: siteUrl(),
    logo: absoluteUrl('/logos/brightdesignslogo-main.png'),
    foundingDate: brand.founded,
    founder: FOUNDERS.map((f) => ({ '@type': 'Person', name: f.name, jobTitle: f.jobTitle })),
    email: CONTACT_EMAIL,
    address: { '@type': 'PostalAddress', addressRegion: 'SC', addressCountry: 'US' },
    areaServed: AREA_SERVED,
    contactPoint: {
      '@type': 'ContactPoint',
      contactType: 'customer service',
      email: CONTACT_EMAIL,
      availableLanguage: 'English',
    },
    ...(sameAs.length > 0 ? { sameAs } : {}),
    knowsAbout: [
      'Marching band show design',
      'Marching band music arranging',
      'Marching band drill design',
      'Wind and color guard choreography',
      'Program coordination',
      'Marching band adjudication',
      'Indoor winds',
    ],
  }
}

/**
 * The WebSite node. Google reads `name` and `alternateName` here for the site
 * name it shows above results, so the company name is stated once, plainly.
 */
export function createWebSiteSchema(): Schema {
  return {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    '@id': `${siteUrl()}/#website`,
    name: ORGANIZATION_NAME,
    alternateName: brand.alternateName,
    url: siteUrl(),
    description: brand.oneLine,
    inLanguage: 'en-US',
    publisher: organizationRef(),
  }
}

export const organizationSchema = createOrganizationSchema()

/** One service, as /services describes it. `url` is its anchor on that page. */
export function createServiceSchema(service: {
  name: string
  description: string
  serviceType: string
  url?: string
}): Schema {
  return {
    '@context': 'https://schema.org',
    '@type': 'Service',
    name: service.name,
    description: service.description,
    serviceType: service.serviceType,
    ...(service.url ? { url: absoluteUrl(service.url) } : {}),
    provider: organizationRef(),
    areaServed: AREA_SERVED,
    audience: AUDIENCE,
  }
}

// Article Schema for blog posts
export function createArticleSchema(article: {
  headline: string
  description: string
  author: string
  datePublished: string
  dateModified?: string
  image?: string
}): Schema {
  return {
    '@context': 'https://schema.org',
    '@type': 'Article',
    headline: article.headline,
    description: article.description,
    author: article.author === ORGANIZATION_NAME ? organizationRef() : { '@type': 'Person', name: article.author },
    publisher: {
      ...organizationRef(),
      logo: { '@type': 'ImageObject', url: absoluteUrl('/logos/brightdesignslogo-main.png') },
    },
    datePublished: article.datePublished,
    dateModified: article.dateModified || article.datePublished,
    ...(article.image ? { image: { '@type': 'ImageObject', url: absoluteUrl(article.image) } } : {}),
  }
}

/** FAQPage from the same `Faq[]` the page renders (lib/content/faqs.ts). */
export function createFAQSchema(faqs: Faq[]): Schema {
  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: faqs.map((faq) => ({
      '@type': 'Question',
      name: faq.question,
      acceptedAnswer: { '@type': 'Answer', text: faq.answer },
    })),
  }
}

/** CollectionPage whose mainEntity is the ItemList of shows on the page. */
export function createCollectionPageSchema(input: {
  name: string
  description: string
  url: string
  items: Array<{ name: string; url: string }>
}): Schema {
  return {
    '@context': 'https://schema.org',
    '@type': 'CollectionPage',
    name: input.name,
    description: input.description,
    url: absoluteUrl(input.url),
    mainEntity: {
      '@type': 'ItemList',
      itemListElement: input.items.map((item, index) => ({
        '@type': 'ListItem',
        position: index + 1,
        name: item.name,
        url: absoluteUrl(item.url),
      })),
    },
  }
}

/** BreadcrumbList. Paths become absolute URLs (Google requires them). */
export function createBreadcrumbSchema(breadcrumbs: Array<{ name: string; url: string }>): Schema {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: breadcrumbs.map((breadcrumb, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      name: breadcrumb.name,
      item: absoluteUrl(breadcrumb.url),
    })),
  }
}

/** Unique source pieces (title + composer), in first-seen order. */
function basedOn(pieces: PublicPiece[] | undefined): Schema[] {
  const seen = new Set<string>()
  const out: Schema[] = []
  for (const piece of pieces ?? []) {
    const title = piece.title?.trim()
    if (!title) continue
    const composer = piece.composer?.trim() || null
    const key = `${title.toLowerCase()}|${(composer ?? '').toLowerCase()}`
    if (seen.has(key)) continue
    seen.add(key)
    out.push({
      '@type': 'MusicComposition',
      name: title,
      ...(composer ? { composer: { '@type': 'Person', name: composer } } : {}),
    })
  }
  return out
}

/**
 * MusicComposition for a show or an arrangement. `isBasedOn` lists the source
 * pieces (title + composer) the page already loads.
 */
export function createMusicCompositionSchema({
  name,
  description,
  url,
  composer,
  year,
  pieces,
  partOf,
  duration,
  educationalLevel,
  inStock,
}: {
  name: string
  description?: string | null
  url: string
  /** ISO 8601 duration, e.g. PT7M30S. */
  duration?: string | null
  educationalLevel?: string | null
  /** Emits a price-less Offer; we never publish prices. */
  inStock?: boolean
  /** The arrangement's composer credit; shows leave it out. */
  composer?: string | null
  year?: number | string | null
  pieces?: PublicPiece[]
  /** The show an arrangement belongs to. */
  partOf?: { name: string; url: string } | null
}): Schema {
  const sources = basedOn(pieces)
  const composerName = composer?.trim()
  return {
    '@context': 'https://schema.org',
    '@type': 'MusicComposition',
    name,
    ...(description ? { description } : {}),
    url: absoluteUrl(url),
    genre: 'Marching Band',
    creator: organizationRef(),
    ...(composerName ? { composer: { '@type': 'Person', name: composerName } } : {}),
    ...(year ? { dateCreated: String(year) } : {}),
    ...(duration ? { duration } : {}),
    ...(educationalLevel ? { educationalLevel } : {}),
    ...(inStock ? { offers: { '@type': 'Offer', availability: 'https://schema.org/InStock', url: absoluteUrl(url), seller: organizationRef() } } : {}),
    ...(sources.length > 0 ? { isBasedOn: sources } : {}),
    ...(partOf ? { isPartOf: { '@type': 'MusicComposition', name: partOf.name, url: absoluteUrl(partOf.url) } } : {}),
  }
}

/**
 * VideoObject for a show's YouTube performance. Null when there is no URL or
 * no video id can be read from it: the schema needs a real thumbnail and embed.
 */
export function createVideoObjectSchema({
  name,
  description,
  youtubeUrl,
  uploadDate,
}: {
  name: string
  description?: string | null
  youtubeUrl: string | null | undefined
  uploadDate?: string | null
}): Schema | null {
  const videoId = youTubeVideoId(youtubeUrl)
  if (!videoId) return null
  return {
    '@context': 'https://schema.org',
    '@type': 'VideoObject',
    name,
    description: description || `Marching band show performance: ${name}`,
    thumbnailUrl: `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`,
    embedUrl: `https://www.youtube.com/embed/${videoId}`,
    contentUrl: `https://www.youtube.com/watch?v=${videoId}`,
    ...(uploadDate ? { uploadDate } : {}),
    publisher: organizationRef(),
  }
}

/** A show's VideoObject uploadDate: its createdAt, else Jan 1 of its year. */
export function showUploadDate(createdAt: string | null | undefined, year: number | null | undefined): string | null {
  if (createdAt) return createdAt
  return year ? `${year}-01-01` : null
}

// The business node. No priceRange: pricing is quoted per program.
export const localBusinessSchema: Schema = {
  '@context': 'https://schema.org',
  '@type': 'ProfessionalService',
  '@id': `${siteUrl()}/#business`,
  name: ORGANIZATION_NAME,
  alternateName: brand.alternateName,
  slogan: brand.tagline,
  description: brand.short,
  url: siteUrl(),
  logo: absoluteUrl('/logos/brightdesignslogo-main.png'),
  image: absoluteUrl('/logos/brightdesignslogo-main.png'),
  email: CONTACT_EMAIL,
  address: { '@type': 'PostalAddress', addressRegion: 'SC', addressCountry: 'US' },
  areaServed: AREA_SERVED,
  parentOrganization: organizationRef(),
  hasOfferCatalog: {
    '@type': 'OfferCatalog',
    name: 'Marching band design services',
    itemListElement: serviceGroups.map((group) => ({
      '@type': 'OfferCatalog',
      name: group.name,
      itemListElement: group.services.map((service) => ({
        '@type': 'Offer',
        itemOffered: {
          '@type': 'Service',
          name: service.name,
          description: service.description,
          url: absoluteUrl(`/services#${service.id}`),
        },
      })),
    })),
  },
  knowsAbout: [
    'Bands of America',
    'State marching band championships',
    'Competitive marching band show design',
    'Indoor winds',
    'Music education',
  ],
}

/** Every service on /services as its own Service node, in page order. */
export const serviceSchemas: Schema[] = services.map((service) =>
  createServiceSchema({
    name: service.name,
    description: service.description,
    serviceType: `Marching band ${service.name.toLowerCase()}`,
    url: `/services#${service.id}`,
  }),
)

const serviceSchemaFor = (id: (typeof services)[number]['id']): Schema =>
  serviceSchemas[services.findIndex((service) => service.id === id)]

export const marchingBandSchemas = {
  organization: organizationSchema,
  localBusiness: localBusinessSchema,
  website: createWebSiteSchema(),
  /** All eight services (/services). */
  services: serviceSchemas,
  /** Buying a complete show from the catalog (/shows). */
  resale: serviceSchemaFor('resale'),
  /** Building a show from library movements (/arrangements). */
  buildYourOwn: serviceSchemaFor('build-your-own'),
}
