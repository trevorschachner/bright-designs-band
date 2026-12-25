import { NextResponse } from 'next/server'
import { reportError } from '@/lib/observability/report-error'
import { searchSite } from '@/lib/services/build-catalog'
import type { SiteSearchResponse } from '@/lib/build/types'

/**
 * Site search for the header palette (#83): `GET /api/search?q=libertango`.
 * Shows, arrangements (with what a row needs to play and add them), the
 * source pieces that matched and collections. Public fields only.
 *
 * A short private cache: the same query typed twice in a minute does not hit
 * the database again, and nothing shared holds a visitor's searches.
 */
const HEADERS = { 'Cache-Control': 'private, max-age=60', 'X-Robots-Tag': 'noindex' }

const EMPTY: SiteSearchResponse = { query: '', fuzzy: false, arrangements: [], shows: [], pieces: [], collections: [] }

export async function GET(request: Request) {
  const q = (new URL(request.url).searchParams.get('q') ?? '').trim().slice(0, 200)
  if (q.length < 2) return NextResponse.json({ ...EMPTY, query: q }, { headers: HEADERS })
  try {
    return NextResponse.json(await searchSite(q), { headers: HEADERS })
  } catch (error) {
    await reportError(error, { operation: 'GET /api/search' })
    return NextResponse.json({ error: 'Search is unavailable' }, { status: 500, headers: { 'Cache-Control': 'no-store' } })
  }
}
