import { decodePDFRawStream, PDFArray, PDFDocument, PDFRawStream, type PDFPage } from 'pdf-lib'

/** Text drawn by one page's content, with the text matrix it was drawn at: [a, b, c, d, e, f]. */
export type DrawnText = { text: string; matrix: number[]; size: number }

/** Reads back what pdf-lib's drawText wrote (hex WinAnsi strings), page by page. */
export async function drawnText(bytes: Uint8Array): Promise<DrawnText[][]> {
  const doc = await PDFDocument.load(bytes)
  return doc.getPages().map(pageText)
}

function pageText(page: PDFPage): DrawnText[] {
  const contents = page.node.Contents()
  const streams = contents instanceof PDFArray ? contents.asArray().map((ref) => page.doc.context.lookup(ref)) : [contents]
  const source = streams
    .map((stream) => (stream instanceof PDFRawStream ? Buffer.from(decodePDFRawStream(stream).decode()).toString('latin1') : ''))
    .join('\n')
  const operators = /([\d.]+) Tf|((?:-?[\d.e-]+ ){6})Tm|<([0-9A-Fa-f]*)> Tj/g
  const out: DrawnText[] = []
  let size = 0
  let matrix: number[] = []
  for (const [, tf, tm, hex] of source.matchAll(operators)) {
    if (tf) size = Number(tf)
    else if (tm) matrix = tm.trim().split(' ').map(Number)
    else out.push({ text: new TextDecoder('windows-1252').decode(Buffer.from(hex, 'hex')), matrix, size })
  }
  return out
}
