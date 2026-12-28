import { NextResponse } from 'next/server'
import { reportError } from '@/lib/observability/report-error'
import { browseBuildCatalog, getBuildArrangementsByIds, getBuildShowParts } from '@/lib/services/build-catalog'
import { ARRANGEMENT_SCENES, type ArrangementScene } from '@/lib/validation/enums'
import { MAX_LINES } from '@/lib/validation/show-requests'
import type { BuildCatalogResponse } from '@/lib/build/types'

/**
 * The show builder's view of the catalog (#84). Public fields only. One of:
 *
 * - `?ids=1,2,3`: those arrangements as they are now (the builder refreshes
 *   its lines with this when it opens).
 * - `?show=12`: a show's parts in order ("Use this whole show").
 * - `?q=tango&role=Opener`: search, or with no `q` the catalog, featured first.
 *
 * Not cached: it answers a search box, and the builder must see a part that
 * was just retitled or removed.
 */
const HEADERS = { 'Cache-Control': 'no-store' }

const parseRole = (value: string | null): ArrangementScene | null =>
  (ARRANGEMENT_SCENES as readonly string[]).includes(value ?? '') ? (value as ArrangementScene) : null

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url)
  try {
    const ids = searchParams.get('ids')
    if (ids !== null) {
      const list = ids
        .split(',')
        .map((id) => Number(id))
        .filter((id) => Number.isInteger(id) && id > 0)
        .slice(0, MAX_LINES * 2)
      const body: BuildCatalogResponse = { arrangements: await getBuildArrangementsByIds(list), shows: [], fuzzy: false }
      return NextResponse.json(body, { headers: HEADERS })
    }

    const show = searchParams.get('show')
    if (show !== null) {
      const showId = Number(show)
      const found = Number.isInteger(showId) && showId > 0 ? await getBuildShowParts(showId) : null
      if (!found) return NextResponse.json({ error: 'Unknown show' }, { status: 404, headers: HEADERS })
      return NextResponse.json({ show: found.show, arrangements: found.parts }, { headers: HEADERS })
    }

    const body = await browseBuildCatalog({ q: searchParams.get('q') ?? '', role: parseRole(searchParams.get('role')) })
    return NextResponse.json(body, { headers: HEADERS })
  } catch (error) {
    await reportError(error, { operation: 'GET /api/build/catalog' })
    return NextResponse.json({ error: 'Could not load the catalog' }, { status: 500, headers: HEADERS })
  }
}
