import { describe, expect, it, vi } from 'vitest'

vi.mock('next/navigation', () => ({ useRouter: () => ({ push: vi.fn() }) }))

import { draftToCart } from '../KeepBuildingButton'
import { cartSchema } from '@/lib/build/cart'
import type { RequestDetail } from '@/lib/services/show-requests'

const line = (extra: Partial<RequestDetail['lines'][number]>): RequestDetail['lines'][number] => ({
  id: 1, position: 0, kind: 'arrangement', title: 'El Dorado', showTitle: 'Gold Rush', durationSeconds: 105, scene: 'Opener',
  fromShowId: 5, changes: [{ kind: 'length', note: 'Cut it' }], brief: null, lineStatus: 'pending', clientNote: null,
  arrangementId: 1, slug: 'el-dorado', audioUrl: null, ...extra,
})

const draft: RequestDetail = {
  id: '11111111-1111-4111-8111-111111111111',
  status: 'draft',
  directorName: 'Dana Director',
  directorEmail: 'dana@school.example',
  directorRole: null,
  school: 'Riverside High School',
  season: '2027',
  bandSize: null,
  level: 'not-a-level',
  services: ['winds', 'made-up'],
  targetRuntime: null,
  deadline: null,
  notes: null,
  submittedAt: null,
  createdAt: '2026-12-23T12:00:00.000Z',
  updatedAt: '2026-12-23T12:00:00.000Z',
  lines: [
    line({}),
    line({ id: 2, position: 1, title: 'Gone', arrangementId: null, slug: null }),
    line({
      id: 3, position: 2, kind: 'new_custom', title: 'Clair de Lune', arrangementId: null, slug: null, fromShowId: null, changes: [],
      brief: { songTitle: 'Clair de Lune', artist: 'Debussy', link: '', notes: 'Slow', role: 'Ballad' },
    }),
  ],
}

describe('draftToCart', () => {
  it('turns a saved draft into a valid cart, tied to its token, without parts the catalog lost', () => {
    const cart = draftToCart(draft, 'token-1')
    expect(cartSchema.safeParse(cart).success).toBe(true)
    expect(cart.draftToken).toBe('token-1')
    expect(cart.lines.map((l) => l.key)).toEqual(['a:1', 'c:draft-3'])
    expect(cart.lines[0]).toMatchObject({ fromShowId: 5, changes: [{ kind: 'length', note: 'Cut it' }] })
    expect(cart.lines[1]).toMatchObject({ songTitle: 'Clair de Lune', role: 'Ballad' })
    expect(cart.plan).toMatchObject({ name: 'Dana Director', school: 'Riverside High School', season: '2027', level: null, services: ['winds'] })
  })
})
