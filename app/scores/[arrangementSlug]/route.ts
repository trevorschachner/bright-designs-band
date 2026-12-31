import { after, NextResponse, type NextRequest } from 'next/server'
import { reportError } from '@/lib/observability/report-error'
import { scoreAccess } from '@/lib/scores/access'
import { releaseScoreView } from '@/lib/scores/daily-cap'
import { followUpView, visitSource } from '@/lib/scores/follow-up'
import { stampPerusalScore } from '@/lib/scores/stamp'
import { readPerusalScore } from '@/lib/services/perusal-scores'
import { PRIVATE_HEADERS } from '@/lib/utils/api-helpers'

const HEADERS = { ...PRIVATE_HEADERS, 'X-Robots-Tag': 'noindex' }

/**
 * GET /scores/<arrangement slug>: the part's perusal score, stamped for the
 * holder of the score pass (#102). Opened in its own tab, so a visitor who may
 * not have it is sent to the arrangement's page, which says why.
 *
 *   200  application/pdf, every page stamped
 *   303  /arrangements/<slug>?score=request   no valid pass: open the form
 *   303  /arrangements/<slug>?score=limit     15 scores already opened today
 *   404  unknown part, or it has no perusal score
 *   429  far too many requests with this pass, with Retry-After
 *   500  the score could not be read or stamped; the original is never sent
 *
 * Link to it with a plain <a>, never next/link: a prefetch would count as an open.
 */
export async function GET(request: NextRequest, { params }: { params: Promise<{ arrangementSlug: string }> }) {
  const { arrangementSlug: slug } = await params
  const now = new Date()
  const backToPage = (reason: 'request' | 'limit') =>
    NextResponse.redirect(new URL(`/arrangements/${encodeURIComponent(slug)}?score=${reason}`, request.url), { status: 303, headers: HEADERS })
  try {
    const result = await scoreAccess(request, slug, 'claim', now)
    if (result.access === 'no_score') return new NextResponse('Not found', { status: 404, headers: HEADERS })
    if (result.access === 'no_pass') return backToPage('request')
    if (result.access === 'cap_reached') return backToPage('limit')
    if (result.access === 'rate_limited') {
      return new NextResponse('Too many requests. Please try again later.', {
        status: 429,
        headers: { ...HEADERS, 'Retry-After': String(result.retryAfterSeconds) },
      })
    }

    const { viewer, part, path, isNew } = result
    let stamped: Uint8Array
    try {
      stamped = await stampPerusalScore(await readPerusalScore(path), viewer, now)
    } catch (error) {
      // They never saw it, so it does not count. A function killed mid-request
      // (a timeout) never gets here: that view stays counted, and trying the
      // same score again is free.
      if (isNew) await releaseScoreView(viewer, part.id, now)
      throw error
    }

    after(() => followUpView({ viewer, part, isNew, ...visitSource(request, viewer) }))
    return new NextResponse(stamped as BodyInit, {
      headers: { ...HEADERS, 'Content-Type': 'application/pdf', 'Content-Disposition': `inline; filename="${part.slug}-perusal.pdf"` },
    })
  } catch (error) {
    await reportError(error, { operation: 'GET /scores/[arrangementSlug]', slug })
    return new NextResponse('Something went wrong. Please try again later.', { status: 500, headers: HEADERS })
  }
}

/** Next would otherwise answer HEAD by running GET, which counts as an open. */
export function HEAD() {
  return new NextResponse(null, { status: 405, headers: { ...HEADERS, Allow: 'GET' } })
}
