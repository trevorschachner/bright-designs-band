/**
 * Copy rules for the public pages, checked against the source: the phrases the
 * owners have ruled out, the inquiry form's service list, and the process
 * steps that /process shares with /services.
 */
import { describe, expect, it } from 'vitest'
import { readdirSync, readFileSync, statSync } from 'fs'
import path from 'path'

import { services } from '../brand'
import { INQUIRY_SERVICES } from '../contact'
import { processContent } from '../process'
import { servicesContent } from '../services'
import { toServiceCategories } from '@/lib/validation/contact'
import { generateContactEmailTemplate, generateCustomerConfirmationTemplate } from '@/lib/email/templates'
import { attioServices } from '@/lib/integrations/attio'
import type { ContactFormData } from '@/lib/email/types'

const ROOT = path.resolve(__dirname, '../../..')
const SCAN = ['app', 'components', 'lib/content', 'content']
const SKIP = ['app/admin', 'components/features/admin', '__tests__']
const BANNED = ['partial custom', 'partial-custom', 'pre-written', 'within 24 hours']

function walk(dir: string, out: string[] = []): string[] {
  for (const name of readdirSync(dir)) {
    const abs = path.join(dir, name)
    const rel = path.relative(ROOT, abs).split(path.sep).join('/')
    if (SKIP.some((s) => rel === s || rel.startsWith(`${s}/`) || rel.split('/').includes(s))) continue
    if (statSync(abs).isDirectory()) walk(abs, out)
    else if (/\.(tsx?|md|txt)$/.test(name)) out.push(rel)
  }
  return out
}

describe('public copy', () => {
  it('never says "partial custom" or promises a reply "within 24 hours"', () => {
    const found: string[] = []
    for (const file of SCAN.flatMap((d) => walk(path.join(ROOT, d)))) {
      const lines = readFileSync(path.join(ROOT, file), 'utf8').toLowerCase().split('\n')
      lines.forEach((line, i) => {
        for (const phrase of BANNED) if (line.includes(phrase)) found.push(`${file}:${i + 1}  "${phrase}"`)
      })
    }
    expect(found).toEqual([])
  })
})

describe('the inquiry form’s services', () => {
  const offered = INQUIRY_SERVICES.filter((s) => s.id !== 'other')

  it('are the eight services, named and ordered as on /services, plus "Other"', () => {
    expect(offered.map(({ id, label }) => ({ id, label }))).toEqual(services.map(({ id, name }) => ({ id, label: name })))
    expect(INQUIRY_SERVICES.at(-1)).toEqual({ id: 'other', label: 'Other (tell us in the notes)' })
  })

  it('all pass validation, and so do the ids the form posted before', () => {
    const current = INQUIRY_SERVICES.map((s) => s.id)
    expect(toServiceCategories([...current])).toEqual(current)
    const earlier = ['wind-arranging', 'program-coordination', 'drill', 'choreography', 'copyright', 'percussion', 'solos', 'other']
    expect(toServiceCategories(earlier)).toEqual(earlier)
  })

  it('appear by name in the staff email and the confirmation', () => {
    const data: ContactFormData = {
      firstName: 'Jane',
      lastName: 'Smith',
      email: 'jane@example.com',
      services: toServiceCategories(INQUIRY_SERVICES.map((s) => s.id)),
      message: '',
    }
    const staff = generateContactEmailTemplate(data).text
    const confirmation = generateCustomerConfirmationTemplate(data, 'inquiry').text
    for (const { label } of offered) {
      expect(staff).toContain(label)
      expect(confirmation).toContain(label)
    }
    expect(staff).not.toContain('custom-music')
  })

  it('each reach Attio as a Services option', () => {
    expect(attioServices(INQUIRY_SERVICES.map((s) => s.id))).toEqual([
      'Custom music',
      'Winds',
      'Percussion',
      'Sound design',
      'Build your own show',
      'Full show resale',
      'Drill',
      'Choreography',
      'Aesthetic design',
      'Coordination',
      'Judging',
    ])
  })
})

describe('/process', () => {
  it('has the same steps, with the same names in the same order, as /services', () => {
    expect(processContent.steps.map((s) => s.name)).toEqual(servicesContent.process.steps.map((s) => s.name))
    expect(processContent.steps.map((s) => s.name)).toEqual([
      'First call',
      'Agreement',
      'Concept and cut track',
      'Drafts',
      'Delivery',
      'Rehearsal adjustments',
    ])
    for (const step of processContent.steps) expect(step.more.length).toBeGreaterThan(0)
  })

  it('does not name who replies', () => {
    expect(JSON.stringify(processContent)).not.toContain('Trevor or Brighton')
  })
})
