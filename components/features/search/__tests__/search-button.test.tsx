import { describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'

vi.mock('next/dynamic', () => ({
  default: () =>
    function Palette({ open }: { open: boolean }) {
      return open ? <div role="dialog">palette</div> : null
    },
}))

import { SearchButton } from '../SearchButton'

describe('SearchButton', () => {
  it('opens from the button, ⌘K, Ctrl+K and "/", but not "/" typed into a field', async () => {
    render(
      <>
        <SearchButton />
        <SearchButton shortcuts={false} />
        <input aria-label="Name" />
      </>
    )
    expect(screen.queryByRole('dialog')).toBeNull()

    fireEvent.keyDown(screen.getByLabelText('Name'), { key: '/' })
    expect(screen.queryByRole('dialog')).toBeNull()

    fireEvent.keyDown(window, { key: '/' })
    await waitFor(() => expect(screen.getAllByRole('dialog')).toHaveLength(1))

    fireEvent.keyDown(window, { key: 'k', metaKey: true })
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
    fireEvent.keyDown(window, { key: 'k', ctrlKey: true })
    await waitFor(() => expect(screen.getAllByRole('dialog')).toHaveLength(1))
    fireEvent.keyDown(window, { key: 'K', metaKey: true })
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())

    fireEvent.click(screen.getAllByRole('button', { name: 'Search shows and arrangements' })[1])
    await waitFor(() => expect(screen.getAllByRole('dialog')).toHaveLength(1))
  })
})
