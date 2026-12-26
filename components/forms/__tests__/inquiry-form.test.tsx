import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { InquiryForm, VERIFICATION_HELP } from '@/components/forms/inquiry-form'

beforeEach(() => {
  // Radix radio and checkbox measure themselves; jsdom has no ResizeObserver.
  vi.stubGlobal('ResizeObserver', class { observe() {} unobserve() {} disconnect() {} })
})

afterEach(() => {
  vi.unstubAllGlobals()
})

async function fillRequired(user: ReturnType<typeof userEvent.setup>) {
  await user.type(screen.getByLabelText('Your name'), 'Jane Doe')
  await user.type(screen.getByLabelText('Email'), 'jane@school.org')
  await user.type(screen.getByLabelText('School or organization'), 'Anytown High School')
  await user.click(screen.getByRole('radio', { name: '51-100 members' }))
  await user.click(screen.getByRole('radio', { name: 'Grade 3–4' }))
}

describe('InquiryForm', () => {
  it('never pre-disables submit, and explains a missing spam check instead of sending', async () => {
    const user = userEvent.setup()
    const onSubmit = vi.fn()
    render(<InquiryForm onSubmit={onSubmit} isLoading={false} isGeneralInquiry />)

    const submit = screen.getByRole('button', { name: /submit inquiry/i })
    expect(submit).toBeEnabled()

    await fillRequired(user)
    await user.click(submit)

    expect(await screen.findByRole('alert')).toHaveTextContent(VERIFICATION_HELP)
    expect(onSubmit).not.toHaveBeenCalled()
  })

  it('reports empty required fields only on submit, with plain messages', async () => {
    const user = userEvent.setup()
    render(<InquiryForm onSubmit={() => {}} isLoading={false} isGeneralInquiry />)

    await user.click(screen.getByLabelText('Your name'))
    await user.tab()
    expect(screen.queryByText('Enter your name.')).not.toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: /submit inquiry/i }))
    expect(await screen.findByText('Enter your name.')).toBeInTheDocument()
    expect(screen.getByText('Enter your school or organization.')).toBeInTheDocument()
    // Unpicked radio groups: zod v4 has no `required_error`, so these come
    // from an `error` callback that fires only for a missing value.
    expect(screen.getByText("Choose your band's size.")).toBeInTheDocument()
    expect(screen.getByText('Choose the difficulty your band plays well.')).toBeInTheDocument()
    // Services are optional.
    expect(screen.queryByText(/at least one service/i)).not.toBeInTheDocument()
  })

  it('flags a mistyped email when the user leaves the field', async () => {
    const user = userEvent.setup()
    render(<InquiryForm onSubmit={() => {}} isLoading={false} isGeneralInquiry />)

    const email = screen.getByLabelText('Email')
    expect(email).toHaveAttribute('type', 'email')
    expect(email).toHaveAttribute('autocomplete', 'email')
    // The browser's own email bubble would block the form's messages.
    expect(email.closest('form')).toHaveAttribute('novalidate')
    await user.type(email, 'director@')
    await user.tab()
    expect(await screen.findByText(/Enter an email address/)).toBeInTheDocument()
  })

  it('shows a send failure passed by the caller', () => {
    render(<InquiryForm onSubmit={() => {}} isLoading={false} submitError="Could not send." />)
    expect(screen.getByRole('alert')).toHaveTextContent('Could not send.')
  })

  it('skips the topic field on a general inquiry with nothing prefilled', () => {
    const { unmount } = render(<InquiryForm onSubmit={() => {}} isLoading={false} isGeneralInquiry />)
    expect(screen.queryByLabelText("What you're asking about")).not.toBeInTheDocument()
    unmount()
    render(<InquiryForm onSubmit={() => {}} isLoading={false} isGeneralInquiry showTitle="Starlight" />)
    expect(screen.getByLabelText("What you're asking about")).toHaveValue('Starlight')
  })
})
