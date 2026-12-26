import { describe, expect, it } from 'vitest'
import { degrees, PDFDocument, scale, StandardFonts } from 'pdf-lib'
import { stampPerusalScore } from '../stamp'
import { drawnText } from './pdf-text'

/** The perusal stamp (#102): on every page, readable, whatever the page or the name looks like. */

const DATE = new Date('2026-12-26T15:00:00Z')
const holder = { name: 'Dana Director', school: 'Rock Canyon HS', email: 'dana@school.example' }
const FOOTER = 'Prepared for Dana Director, Rock Canyon HS · December 26, 2026 · brightdesigns.band · Not for performance or reproduction'

type PageSpec = { size?: [number, number]; rotate?: number; crop?: [number, number, number, number] }

async function score(pages: PageSpec[]): Promise<Uint8Array> {
  const doc = await PDFDocument.create()
  const font = await doc.embedFont(StandardFonts.TimesRoman)
  pages.forEach(({ size = [792, 1224], rotate = 0, crop }, index) => {
    const page = doc.addPage(size)
    page.setRotation(degrees(rotate))
    if (crop) page.setCropBox(...crop)
    page.drawText(`Bar ${index + 1}`, { x: 50, y: 50, font, size: 12 })
  })
  return doc.save()
}

const stampFor = async (over: Partial<typeof holder>) => {
  const [[, , footer]] = await drawnText(await stampPerusalScore(await score([{}]), { ...holder, ...over }, DATE))
  return footer.text
}

describe('stampPerusalScore', () => {
  it('puts the diagonal and the exact footer on every page, over the music', async () => {
    const pages = await drawnText(await stampPerusalScore(await score([{}, {}, {}, {}]), holder, DATE))
    expect(pages.map((texts) => texts.map((t) => t.text))).toEqual(
      [1, 2, 3, 4].map((bar) => [`Bar ${bar}`, 'PERUSAL ONLY', FOOTER])
    )
  })

  it('dates the footer in Eastern time', async () => {
    const [[, , footer]] = await drawnText(await stampPerusalScore(await score([{}]), holder, new Date('2026-12-27T03:00:00Z')))
    expect(footer.text).toContain('December 26, 2026')
  })

  it('keeps the stamp inside the visible page for mixed sizes, rotations and offset crop boxes', async () => {
    const specs: PageSpec[] = [
      { size: [612, 792] },
      { size: [1224, 792] },
      { size: [300, 200] },
      ...[90, 180, 270].map((rotate) => ({ rotate })),
      { rotate: 90, crop: [100, 200, 400, 500] },
    ]
    const pages = await drawnText(await stampPerusalScore(await score(specs), holder, DATE))
    pages.forEach((texts, index) => {
      const { size: [w, h] = [792, 1224], crop = [0, 0, w, h], rotate = 0 } = specs[index]
      const [, diagonal, footer] = texts
      for (const { text, matrix: [a, b, , , e, f], size } of [diagonal, footer]) {
        // Helvetica averages well over 0.45 em a character here, so this end point is inside if the text is.
        const run = text.length * size * 0.45
        for (const [x, y] of [[e, f], [e + a * run, f + b * run]]) {
          expect(x).toBeGreaterThanOrEqual(crop[0])
          expect(x).toBeLessThanOrEqual(crop[0] + crop[2])
          expect(y).toBeGreaterThanOrEqual(crop[1])
          expect(y).toBeLessThanOrEqual(crop[1] + crop[3])
        }
      }
      // The footer reads left to right once the viewer has turned the page.
      const [a, b] = footer.matrix
      expect(Math.round((Math.atan2(b, a) * 180) / Math.PI + 360) % 360).toBe(rotate)
    })
  })

  it('keeps the footer on the paper when the crop box is larger than the page', async () => {
    const [[, , footer]] = await drawnText(await stampPerusalScore(await score([{ size: [612, 792], crop: [-200, -200, 1012, 1192] }]), holder, DATE))
    expect(footer.matrix[4]).toBeGreaterThan(0)
    expect(footer.matrix[5]).toBeGreaterThan(0)
  })

  it('is not thrown off by a page that leaves its coordinate system scaled', async () => {
    const doc = await PDFDocument.create()
    const page = doc.addPage([612, 792])
    page.pushOperators(scale(0.1, 0.1))
    const stamped = await PDFDocument.load(await stampPerusalScore(await doc.save(), holder, DATE))
    // Original content is wrapped in its own save/restore, and the stamp follows it.
    expect(stamped.getPage(0).node.Contents()).toMatchObject({ array: { length: 4 } })
  })

  it('prints names the PDF font can show as typed', async () => {
    expect(await stampFor({ name: 'Ana Gutiérrez', school: 'L’École – Sud' })).toContain('Prepared for Ana Gutiérrez, L’École – Sud ·')
  })

  it('never fails on a name the font cannot show', async () => {
    expect(await stampFor({ name: 'Dana 🎺 Director' })).toContain('Prepared for Dana Director, Rock Canyon HS ·')
    expect(await stampFor({ name: 'Ștefan Dvořák' })).toContain('Prepared for Stefan Dvorák, ')
    expect(await stampFor({ name: 'Łukasz Đorđević' })).toContain('Prepared for Lukasz Dordevic, ')
    // Decomposed input (e + combining accent) is the same letter.
    expect(await stampFor({ name: 'Jose\u0301' })).toContain('Prepared for José, ')
  })

  it('names the visitor by email when nothing of the name can be shown', async () => {
    expect(await stampFor({ name: '李小龍', school: '東京高校' })).toContain('Prepared for dana@school.example · December')
  })

  it('stamps a 60-page score in well under the function limit', async () => {
    const bytes = await score(Array.from({ length: 60 }, () => ({})))
    const started = performance.now()
    await stampPerusalScore(bytes, holder, DATE)
    expect(performance.now() - started).toBeLessThan(3000)
  })
})
