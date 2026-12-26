import { describe, expect, it, vi, beforeEach } from 'vitest'
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'

const actions = vi.hoisted(() => ({
  updateRequestItem: vi.fn(),
  updateRequestStatus: vi.fn(),
  retryAttioSync: vi.fn(),
}))
vi.mock('@/lib/actions/show-requests', () => actions)

import { RequestEditor } from '../[id]/RequestEditor'
import type { AdminRequestDetail } from '@/lib/services/show-requests'

const request: AdminRequestDetail = {
  id: '11111111-1111-4111-8111-111111111111',
  status: 'submitted',
  directorName: 'Dana Director',
  directorEmail: 'dana@school.example',
  directorRole: null,
  school: 'Riverside High School',
  season: '2027',
  bandSize: { winds: 60, battery: 12, frontEnsemble: null, guard: null },
  level: null,
  services: ['winds'],
  targetRuntime: '7:30',
  deadline: null,
  notes: 'We march 96.',
  submittedAt: '2026-12-23T12:00:00.000Z',
  createdAt: '2026-12-23T12:00:00.000Z',
  updatedAt: '2026-12-23T12:00:00.000Z',
  attribution: null,
  attioPersonId: null,
  attioDealId: null,
  attioRecordUrl: null,
  attioSyncError: 'Attio 500',
  attioSyncedAt: '2026-12-23T12:00:05.000Z',
  emailError: null,
  lines: [
    { id: 1, position: 1, kind: 'arrangement', title: 'El Dorado', showTitle: 'Gold Rush', durationSeconds: 105, scene: 'Opener', fromShowId: 5,
      changes: [{ kind: 'length', note: 'Cut to 1:20' }], brief: null, lineStatus: 'pending', clientNote: null, internalNote: null,
      arrangementId: 1, slug: 'el-dorado', audioUrl: '/media/a.mp3' },
    { id: 2, position: 2, kind: 'new_custom', title: 'Clair de Lune', showTitle: null, durationSeconds: null, scene: 'Ballad', fromShowId: null,
      changes: [], brief: { songTitle: 'Clair de Lune', artist: 'Debussy', link: 'javascript:alert(1)', notes: 'Slow', role: 'Ballad' },
      lineStatus: 'pending', clientNote: null, internalNote: null, arrangementId: null, slug: null, audioUrl: null },
  ],
}

beforeEach(() => {
  for (const fn of Object.values(actions)) fn.mockReset()
})

describe('RequestEditor', () => {
  it('shows the request, the changes asked for, and never links an unsafe URL', () => {
    render(<RequestEditor request={request} />)
    expect(screen.getByRole('heading', { level: 1, name: 'Riverside High School' })).toBeTruthy()
    expect(screen.getByText(/Cut to 1:20/)).toBeTruthy()
    expect(screen.getByText('Whole show')).toBeTruthy()
    expect(screen.getByText('New custom')).toBeTruthy()
    expect(screen.getByRole('link', { name: 'Open arrangement' }).getAttribute('href')).toBe('/admin/arrangements/1')
    expect(document.querySelector('audio')?.getAttribute('src')).toBe('/media/a.mp3')
    expect(document.querySelector('a[href^="javascript"]')).toBeNull()
    expect(screen.getByText(/Sync failed/)).toBeTruthy()
  })

  it('saves a movement with the loaded stamp, then uses the new stamp for the next save', async () => {
    actions.updateRequestItem.mockResolvedValue({
      ok: true,
      data: { itemId: 1, lineStatus: 'needs_quote', clientNote: 'We can do that.', internalNote: null, updatedAt: '2026-12-23T13:00:00.000Z' },
    })
    actions.updateRequestStatus.mockResolvedValue({ ok: true, data: { status: 'in_review', updatedAt: '2026-12-23T13:05:00.000Z' } })
    render(<RequestEditor request={request} />)

    const first = screen.getAllByRole('listitem')[0]
    fireEvent.change(within(first).getByLabelText('Our answer'), { target: { value: 'needs_quote' } })
    fireEvent.change(within(first).getByLabelText('Note for the director'), { target: { value: 'We can do that.' } })
    fireEvent.click(within(first).getByRole('button', { name: 'Save movement' }))
    await waitFor(() => expect(within(first).getByText('Saved.')).toBeTruthy())
    expect(actions.updateRequestItem).toHaveBeenCalledWith({
      requestId: request.id, itemId: 1, lineStatus: 'needs_quote', clientNote: 'We can do that.', internalNote: '', updatedAt: request.updatedAt,
    })

    fireEvent.change(screen.getByLabelText('Where this request stands'), { target: { value: 'in_review' } })
    fireEvent.click(screen.getByRole('button', { name: 'Save status' }))
    await waitFor(() => expect(actions.updateRequestStatus).toHaveBeenCalled())
    expect(actions.updateRequestStatus).toHaveBeenCalledWith({ id: request.id, status: 'in_review', updatedAt: '2026-12-23T13:00:00.000Z' })
  })

  it('tells the editor when someone else got there first, and retries Attio', async () => {
    actions.updateRequestStatus.mockResolvedValue({ ok: false, error: 'stale' })
    actions.retryAttioSync.mockResolvedValue({
      ok: true,
      data: { synced: true, attioRecordUrl: 'https://app.attio.com/bright-designs/deals/1', attioSyncError: null, attioSyncedAt: '2026-12-23T14:00:00.000Z' },
    })
    render(<RequestEditor request={request} />)
    fireEvent.change(screen.getByLabelText('Where this request stands'), { target: { value: 'quoted' } })
    fireEvent.click(screen.getByRole('button', { name: 'Save status' }))
    await waitFor(() => expect(screen.getByText(/Someone else changed this request/)).toBeTruthy())

    fireEvent.click(screen.getByRole('button', { name: 'Retry Attio sync' }))
    await waitFor(() => expect(screen.getByText('Synced.')).toBeTruthy())
    expect(screen.getByRole('link', { name: 'Open in Attio' }).getAttribute('href')).toBe('https://app.attio.com/bright-designs/deals/1')
    expect(screen.queryByText(/Sync failed/)).toBeNull()
  })

  it('a draft is read-only', () => {
    render(<RequestEditor request={{ ...request, status: 'draft', submittedAt: null }} />)
    expect(screen.queryByRole('button', { name: 'Save status' })).toBeNull()
    expect(screen.queryByRole('button', { name: 'Save movement' })).toBeNull()
    expect(screen.queryByRole('button', { name: /Attio/ })).toBeNull()
  })
})
