'use client'

import { useRouter } from 'next/navigation'
import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { CART_VERSION, emptyPlan, type CartLine, type CartState } from '@/lib/build/cart'
import { cartActions, useCart } from '@/lib/build/use-cart'
import type { RequestDetail } from '@/lib/services/show-requests'
import { ARRANGEMENT_SCENES, GRADE_BANDS, type ArrangementScene, type GradeBand } from '@/lib/validation/enums'
import { BUILD_SERVICES, EMPTY_BAND_SIZE, type BuildService } from '@/lib/validation/show-requests'

const sceneOf = (value: string | null): ArrangementScene | null =>
  (ARRANGEMENT_SCENES as readonly string[]).includes(value ?? '') ? (value as ArrangementScene) : null

/** A saved draft as a cart. Parts the catalog has since lost are left out (they could not be sent). */
export function draftToCart(request: RequestDetail, token: string): CartState {
  const lines: CartLine[] = request.lines.flatMap((line): CartLine[] => {
    if (line.kind === 'new_custom') {
      return [
        {
          kind: 'new_custom',
          key: `c:draft-${line.id}`,
          songTitle: line.brief?.songTitle ?? line.title,
          artist: line.brief?.artist ?? '',
          link: line.brief?.link ?? '',
          notes: line.brief?.notes ?? '',
          role: line.brief?.role ?? null,
        },
      ]
    }
    if (line.arrangementId === null || line.slug === null) return []
    return [
      {
        kind: 'arrangement',
        key: `a:${line.arrangementId}`,
        arrangementId: line.arrangementId,
        slug: line.slug,
        title: line.title,
        scene: sceneOf(line.scene),
        durationSeconds: line.durationSeconds,
        composer: null,
        audioUrl: line.audioUrl,
        showTitle: line.showTitle,
        fromShowId: line.fromShowId,
        changes: line.changes,
        unavailable: false,
      },
    ]
  })
  const base = emptyPlan()
  return {
    version: CART_VERSION,
    lines,
    plan: {
      ...base,
      name: request.directorName,
      email: request.directorEmail,
      directorRole: request.directorRole ?? '',
      school: request.school ?? '',
      season: request.season && /^20\d\d$/.test(request.season) ? request.season : base.season,
      bandSize: request.bandSize ?? { ...EMPTY_BAND_SIZE },
      level: (GRADE_BANDS as readonly string[]).includes(request.level ?? '') ? (request.level as GradeBand) : null,
      services: request.services.filter((s): s is BuildService => (BUILD_SERVICES as readonly string[]).includes(s)),
      targetRuntime: request.targetRuntime ?? '',
      deadline: request.deadline ?? '',
      notes: request.notes ?? '',
    },
    draftToken: token,
  }
}

/**
 * "Keep building" on a saved draft: loads it into this browser's cart and
 * opens the builder, where it can be changed and sent. If the browser
 * already holds a different build, it asks before replacing it.
 */
export function KeepBuildingButton({ request, token }: { request: RequestDetail; token: string }) {
  const router = useRouter()
  const cart = useCart()
  const [confirming, setConfirming] = useState(false)
  const wouldReplace = cart.lines.length > 0 && cart.draftToken !== token

  const open = () => {
    // The same draft is already open here: keep whatever was changed since.
    if (cart.draftToken !== token || cart.lines.length === 0) cartActions.replace(draftToCart(request, token))
    router.push('/build')
  }

  if (confirming) {
    return (
      <div className="rounded-lg border border-border p-4">
        <p className="text-sm text-foreground">
          This browser already has a different show in the builder ({cart.lines.length} movement{cart.lines.length === 1 ? '' : 's'}). Opening this
          draft replaces it.
        </p>
        <div className="mt-3 flex flex-wrap gap-2">
          <Button type="button" onClick={open}>
            Replace it and keep building
          </Button>
          <Button type="button" variant="outline" onClick={() => setConfirming(false)}>
            Cancel
          </Button>
        </div>
      </div>
    )
  }

  return (
    <Button type="button" size="lg" onClick={() => (wouldReplace ? setConfirming(true) : open())}>
      Keep building
    </Button>
  )
}
