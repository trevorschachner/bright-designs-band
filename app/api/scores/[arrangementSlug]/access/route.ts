import { NextResponse, type NextRequest } from 'next/server'
import { reportError } from '@/lib/observability/report-error'
import { scoreAccess } from '@/lib/scores/access'
import { DAILY_SCORE_CAP } from '@/lib/scores/daily-cap'
import { PRIVATE_HEADERS } from '@/lib/utils/api-helpers'

/**
 * GET /api/scores/<arrangement slug>/access: what the "View perusal score"
 * button should do (#103). The pass cookie is httpOnly, so the browser has to
 * ask. Uses up no score, but call it on the click, not on page load: a
 * `cap_reached` answer is a visitor being refused, and the first one of the
 * day emails the team.
 *
 *   200 { access: 'granted', url }          open `url` in a new tab
 *   200 { access: 'no_pass' }               show the form, POST it to
 *                                           /api/scores/request, then open
 *                                           /scores/<slug>
 *   200 { access: 'cap_reached', limit }    show the cap message
 *   404 { access: 'no_score' }
 *   429 { error }                           far too many requests with this pass
 *   500 { error }
 */
export async function GET(request: NextRequest, { params }: { params: Promise<{ arrangementSlug: string }> }) {
  const { arrangementSlug: slug } = await params
  const answer = (body: object, status = 200) => NextResponse.json(body, { status, headers: PRIVATE_HEADERS })
  try {
    const result = await scoreAccess(request, slug, 'check', new Date())
    const { access } = result
    if (result.access === 'rate_limited') {
      return NextResponse.json(
        { error: 'Too many requests. Please try again later.' },
        { status: 429, headers: { ...PRIVATE_HEADERS, 'Retry-After': String(result.retryAfterSeconds) } }
      )
    }
    if (access === 'granted') return answer({ access, url: `/scores/${slug}` })
    if (access === 'cap_reached') return answer({ access, limit: DAILY_SCORE_CAP })
    return answer({ access }, access === 'no_score' ? 404 : 200)
  } catch (error) {
    await reportError(error, { operation: 'GET /api/scores/[arrangementSlug]/access', slug })
    return answer({ error: 'Something went wrong. Please try again later.' }, 500)
  }
}
