import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { FreeShowForm } from '@/components/forms/free-show-form'

// The submit button waits for a Turnstile token; hand one over at mount.
vi.mock('@/components/forms/turnstile', async () => {
  const { forwardRef, useEffect } = await import('react')
  return {
    Turnstile: forwardRef<unknown, { onToken: (token: string | null) => void }>(function Turnstile({ onToken }, _ref) {
      useEffect(() => onToken('test-token'), [onToken])
      return null
    }),
  }
})

beforeEach(() => {
  // Radix radio measures itself; jsdom has no ResizeObserver.
  vi.stubGlobal('ResizeObserver', class { observe() {} unobserve() {} disconnect() {} })
})

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('FreeShowForm', () => {
  // Pins the client-side messages across the zod v4 / @hookform/resolvers v5
  // move: the radio groups lost `required_error` and use an `error` callback.
  it('shows the plain required messages on an empty submit', async () => {
    const user = userEvent.setup()
    render(<FreeShowForm />)

    await user.click(screen.getByRole('button', { name: /enter the giveaway/i }))

    expect(await screen.findByText('Please enter your name.')).toBeInTheDocument()
    expect(screen.getByText('Please enter a valid email address.')).toBeInTheDocument()
    expect(screen.getByText('Please enter your group or school name.')).toBeInTheDocument()
    expect(screen.getByText('Please enter your city and state.')).toBeInTheDocument()
    expect(screen.getByText('Please select your group size.')).toBeInTheDocument()
    expect(screen.getByText('Please choose one.')).toBeInTheDocument()
    expect(screen.getAllByText('Please add a sentence or two.')).toHaveLength(2)
  })
})
