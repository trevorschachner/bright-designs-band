import { describe, expect, it } from 'vitest'
import { brand, browseBy, serviceGroups, services } from '../brand'
import { servicesContent } from '../services'
import { collections } from '@/lib/collections'
import { FAQS } from '../faqs'
import { llmsHeader } from '@/lib/seo/llms-header'
import { defaultSEOConfig } from '@/lib/seo/metadata'
import { createOrganizationSchema, createWebSiteSchema, localBusinessSchema, serviceSchemas } from '@/lib/seo/structured-data'

const HEADER = llmsHeader('https://brightdesigns.band')
const DESCRIPTIONS = [brand.oneLine, brand.short, ...brand.long]

describe('the brand copy', () => {
  it('keeps the owners’ wording word for word', () => {
    expect(brand.idea).toBe('Student centered marching band design')
    expect(brand.tagline).toBe('Give your students a show they deserve to perform.')
    expect(brand.timeliness).toBe(
      'We pride ourselves on our timeliness and responsiveness. You don’t have to worry about another designer ghosting you.',
    )
  })

  it('fits the places it is pasted into', () => {
    // A meta description is cut near 160 characters; the default adds a short tail.
    expect(defaultSEOConfig.description.length).toBeLessThanOrEqual(160)
    expect(brand.short.split(/\s+/).length).toBeLessThanOrEqual(55)
    expect(brand.long.join(' ').split(/\s+/).length).toBeLessThanOrEqual(130)
  })

  it('never states a price or a date more exact than "before summer"', () => {
    for (const text of [...DESCRIPTIONS, HEADER, ...FAQS.map((f) => f.answer)]) {
      expect(text).not.toContain('$')
      expect(text).not.toMatch(/\bMay 1\b|\bJune 1\b/)
    }
  })

  it('never says a catalog show includes drill, or that the whole show is done before summer', () => {
    expect(HEADER).toContain('Drill is not part of a catalog show')
    expect(HEADER).toContain('Music is delivered before summer and drill before Labor Day.')
    expect(brand.short).toContain('music before summer and drill before Labor Day')
  })

  it('does not call the company "Bright Designs Band" in running text', () => {
    for (const text of [...DESCRIPTIONS, HEADER]) expect(text).not.toContain('Bright Designs Band')
  })
})

describe('the service list', () => {
  it('is the eight services on /services, in four groups, in page order', () => {
    expect(serviceGroups.map((g) => g.name)).toEqual(['Music', 'Visual design', 'Program coordination', 'Judging'])
    expect(services.map((s) => s.id)).toEqual([
      'custom-music',
      'build-your-own',
      'resale',
      'drill',
      'choreography',
      'aesthetic',
      'coordination',
      'judging',
    ])
    expect(services.map((s) => s.name)).toEqual([
      ...servicesContent.music.paths.map((p) => p.name),
      ...servicesContent.visual.rows.map((r) => r.name),
      servicesContent.coordination.heading,
      servicesContent.judging.heading,
    ])
  })

  it('appears the same way in llms.txt and the structured data', () => {
    for (const service of services) {
      expect(HEADER).toContain(`[${service.name}](https://brightdesigns.band/services#${service.id})`)
    }
    expect(serviceSchemas.map((s) => s.name)).toEqual(services.map((s) => s.name))
    const catalog = localBusinessSchema.hasOfferCatalog as { itemListElement: { name: string; itemListElement: unknown[] }[] }
    expect(catalog.itemListElement.map((g) => g.name)).toEqual(serviceGroups.map((g) => g.name))
    expect(catalog.itemListElement.flatMap((g) => g.itemListElement)).toHaveLength(8)
  })
})

describe('the structured data', () => {
  it('describes the organization with the shared copy', () => {
    expect(createOrganizationSchema()).toMatchObject({
      name: 'Bright Designs',
      legalName: 'Bright Designs LLC',
      alternateName: 'Bright Designs Band',
      slogan: brand.tagline,
      description: brand.short,
    })
  })

  it('names the site for search results', () => {
    expect(createWebSiteSchema()).toMatchObject({ '@type': 'WebSite', name: 'Bright Designs', alternateName: 'Bright Designs Band' })
  })

  it('only claims the states our bands are in', () => {
    expect(JSON.stringify(createOrganizationSchema())).not.toContain('Florida')
    expect(HEADER).not.toContain('Florida')
  })
})

describe('browse-by links', () => {
  it('point at collections that exist', () => {
    const slugs = new Set(collections.map((c) => c.slug))
    for (const link of browseBy) expect(slugs.has(link.slug), link.slug).toBe(true)
  })
})
