import { degrees, ParseSpeeds, PDFDocument, rgb, StandardFonts, type PDFFont, type PDFPage } from 'pdf-lib'
import { scoreDateLabel } from './day'

/**
 * Stamps a perusal score (#102): on every page, a large light-grey diagonal
 * "PERUSAL ONLY" and a footer naming who it was prepared for. Takes and
 * returns bytes; nothing is stored.
 */

const WATERMARK = 'PERUSAL ONLY'
const FOOTER_SIZE = 8
const FOOTER_MARGIN = 14
/** How much of the page diagonal the watermark spans. */
const WATERMARK_SPAN = 0.75
/** Helvetica capitals are about this tall, as a share of the font size. */
const CAP_HEIGHT = 0.72

export type ScoreHolder = { name: string; school: string; email: string }

export async function stampPerusalScore(original: Uint8Array, holder: ScoreHolder, now: Date = new Date()): Promise<Uint8Array> {
  const doc = await PDFDocument.load(original, { parseSpeed: ParseSpeeds.Fastest })
  const bold = await doc.embedFont(StandardFonts.HelveticaBold)
  const regular = await doc.embedFont(StandardFonts.Helvetica)
  const footer = footerText(holder, now, regular)
  for (const page of doc.getPages()) {
    drawWatermark(page, bold)
    drawFooter(page, regular, footer)
  }
  return doc.save({ objectsPerTick: Infinity })
}

function footerText(holder: ScoreHolder, now: Date, font: PDFFont): string {
  const printable = printableIn(font)
  const who = [printable(holder.name) || printable(holder.email), printable(holder.school)].filter(Boolean).join(', ')
  return `Prepared for ${who} · ${scoreDateLabel(now)} · brightdesigns.band · Not for performance or reproduction`
}

/** Latin letters WinAnsi lacks that Unicode does not treat as a plain letter plus an accent. */
const PLAIN_LETTERS: Record<string, string> = { Ł: 'L', ł: 'l', Đ: 'D', đ: 'd', Ħ: 'H', ħ: 'h', Ŧ: 'T', ŧ: 't', ı: 'i' }

/**
 * The standard PDF fonts only have the WinAnsi characters, and drawing any
 * other throws. A letter with an accent or stroke they lack loses it; anything
 * else they lack (emoji, CJK) is left out.
 */
function printableIn(font: PDFFont): (text: string) => string {
  const known = new Set(font.getCharacterSet())
  const has = (char: string) => known.has(char.codePointAt(0)!)
  return (text) =>
    [...text.normalize('NFC')]
      .map((char) => {
        if (has(char)) return char
        if (/\s/.test(char)) return ' '
        const base = PLAIN_LETTERS[char] ?? char.normalize('NFD')[0]
        return has(base) ? base : ''
      })
      .join('')
      .replace(/\s+/g, ' ')
      .trim()
}

/** The crop box, less any part of it that hangs off the paper (viewers ignore that part). */
function visibleBox(page: PDFPage) {
  const crop = page.getCropBox()
  const media = page.getMediaBox()
  const x = Math.max(crop.x, media.x)
  const y = Math.max(crop.y, media.y)
  const width = Math.min(crop.x + crop.width, media.x + media.width) - x
  const height = Math.min(crop.y + crop.height, media.y + media.height) - y
  return width > 0 && height > 0 ? { x, y, width, height } : media
}

/**
 * The page as the reader sees it: its width and height after /Rotate, and a
 * map from a point in that view (origin bottom left) to page coordinates.
 */
function visiblePage(page: PDFPage) {
  const box = visibleBox(page)
  const turn = ((page.getRotation().angle % 360) + 360) % 360
  const sideways = turn === 90 || turn === 270
  const width = sideways ? box.height : box.width
  const height = sideways ? box.width : box.height
  const toPage = (x: number, y: number): { x: number; y: number } => {
    if (turn === 90) return { x: box.x + box.width - y, y: box.y + x }
    if (turn === 180) return { x: box.x + box.width - x, y: box.y + box.height - y }
    if (turn === 270) return { x: box.x + y, y: box.y + box.height - x }
    return { x: box.x + x, y: box.y + y }
  }
  return { width, height, turn, toPage }
}

function drawWatermark(page: PDFPage, font: PDFFont): void {
  const { width, height, turn, toPage } = visiblePage(page)
  const angle = Math.atan2(height, width)
  const length = Math.hypot(width, height) * WATERMARK_SPAN
  const size = length / font.widthOfTextAtSize(WATERMARK, 1)
  // Centre the text on the page: step back half its length, and down half its height.
  const x = width / 2 - (Math.cos(angle) * length) / 2 + (Math.sin(angle) * size * CAP_HEIGHT) / 2
  const y = height / 2 - (Math.sin(angle) * length) / 2 - (Math.cos(angle) * size * CAP_HEIGHT) / 2
  page.drawText(WATERMARK, {
    ...toPage(x, y),
    font,
    size,
    rotate: degrees((angle * 180) / Math.PI + turn),
    color: rgb(0.6, 0.6, 0.6),
    opacity: 0.3,
  })
}

function drawFooter(page: PDFPage, font: PDFFont, text: string): void {
  const { width, turn, toPage } = visiblePage(page)
  // Shrinks rather than runs off a narrow page.
  const size = Math.min(FOOTER_SIZE, (width - 2 * FOOTER_MARGIN) / font.widthOfTextAtSize(text, 1))
  const x = (width - font.widthOfTextAtSize(text, size)) / 2
  page.drawText(text, { ...toPage(x, FOOTER_MARGIN), font, size, rotate: degrees(turn), color: rgb(0.3, 0.3, 0.3) })
}
