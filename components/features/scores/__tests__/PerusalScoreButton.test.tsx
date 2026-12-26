import { act, fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { PerusalScoreButton } from '../PerusalScoreButton'

const tokens = vi.hoisted(() => ({ value: 'token' as string | null, give: (_t: string) => {} }))
vi.mock('@/components/forms/turnstile', async () => {
  const { forwardRef, useEffect, useImperativeHandle } = await import('react')
  return {
    Turnstile: forwardRef(function Turnstile({ onToken }: { onToken: (t: string | null) => void }, ref) {
      useImperativeHandle(ref, () => ({ reset: () => onToken(tokens.value) }))
      useEffect(() => {
        tokens.give = onToken
        onToken(tokens.value)
      }, [onToken])
      return null
    }),
  }
})
vi.mock('@/lib/page-trail', () => ({
  visitorAttribution: vi.fn(async () => ({ pageUrl: '/arrangements/opener', posthogId: 'ph-1' })),
}))

const fetchMock = vi.fn()
const open = vi.fn()
type Tab = { location: { href: string }; close: ReturnType<typeof vi.fn>; opener: unknown }
let tabs: Tab[] = []
const reply = (body: object, status = 200) => ({ ok: status < 400, status, json: async () => body })

beforeEach(() => {
  tokens.value = 'token'
  tabs = []
  fetchMock.mockReset()
  open.mockReset().mockImplementation((url?: string) => {
    const tab: Tab = { location: { href: url ?? '' }, close: vi.fn(), opener: window }
    tabs.push(tab)
    return tab
  })
  vi.stubGlobal('fetch', fetchMock)
  vi.stubGlobal('open', open)
  vi.stubGlobal('ResizeObserver', class { observe() {} unobserve() {} disconnect() {} })
  localStorage.clear()
  window.history.replaceState(null, '', '/arrangements/opener')
})
afterEach(() => vi.unstubAllGlobals())

/** A request that only ends when it is aborted. */
const hang = (_url: string, init: RequestInit) =>
  new Promise((_, reject) => init.signal!.addEventListener('abort', () => reject(new Error('aborted'))))

const scoreUrl = () => `${window.location.origin}/scores/opener`
const button = () => screen.getByRole('button', { name: 'View perusal score: Opener' })
const renderButton = (props: Partial<React.ComponentProps<typeof PerusalScoreButton>> = {}) =>
  render(<PerusalScoreButton slug="opener" title="Opener" showTitle="Apex" kind="part" {...props} />)

async function fillForm(user: ReturnType<typeof userEvent.setup>) {
  await user.type(screen.getByLabelText('Your name'), 'Jane Doe')
  await user.type(screen.getByLabelText('Email'), 'jane@school.org')
  await user.type(screen.getByLabelText('School or organization'), 'Anytown High School')
  await user.click(screen.getByRole('radio', { name: 'Band director' }))
  await user.click(screen.getByRole('checkbox'))
}
const submit = () => screen.getByRole('button', { name: 'View perusal score' })

describe('PerusalScoreButton', () => {
  it('renders nothing for a part with no score', () => {
    const { container } = renderButton({ kind: undefined })
    expect(container).toBeEmptyDOMElement()
  })

  it('labels a combined score "Full show score"', () => {
    renderButton({ kind: 'full-show' })
    expect(screen.getByRole('button', { name: 'Full show score: Opener' })).toHaveTextContent('Full show score')
  })

  it('asks nothing until clicked, then opens the form for a visitor with no pass', async () => {
    const user = userEvent.setup()
    fetchMock.mockResolvedValue(reply({ access: 'no_pass' }))
    renderButton()
    expect(fetchMock).not.toHaveBeenCalled()

    await user.click(button())

    expect(await screen.findByRole('dialog', { name: 'View perusal score' })).toBeInTheDocument()
    expect(fetchMock).toHaveBeenCalledWith('/api/scores/opener/access', expect.anything())
    expect(screen.getByRole('checkbox', { name: 'I agree to the Terms of Use and Privacy Policy' })).not.toBeChecked()
    expect(screen.getByRole('link', { name: 'Terms of Use' })).toHaveAttribute('href', '/terms')
    expect(screen.getByRole('link', { name: 'Privacy Policy' })).toHaveAttribute('href', '/privacy')
    // No blank tab flashes past a first-time visitor.
    expect(open).not.toHaveBeenCalled()
  })

  it('opens the score in a new tab for a visitor with a pass', async () => {
    const user = userEvent.setup()
    fetchMock.mockResolvedValue(reply({ access: 'granted', url: '/scores/opener' }))
    renderButton()

    await user.click(button())

    expect(open).toHaveBeenCalledTimes(1)
    expect(tabs[0].location.href).toBe(scoreUrl())
    expect(tabs[0].opener).toBeNull()
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })

  it('opens the tab during the click once this browser is known to hold a pass', async () => {
    const user = userEvent.setup()
    let answer: (value: unknown) => void = () => {}
    fetchMock.mockReturnValue(new Promise((resolve) => (answer = resolve)))
    localStorage.setItem('bdb_has_score_pass', '1')
    renderButton()

    await user.click(button())
    // Still waiting for the server: a tab opened now is not blocked as a popup.
    expect(open).toHaveBeenCalledWith('', '_blank')
    answer(reply({ access: 'granted', url: '/scores/opener' }))

    await vi.waitFor(() => expect(tabs[0].location.href).toBe(scoreUrl()))
  })

  it('closes that tab and shows the form when the pass has run out', async () => {
    const user = userEvent.setup()
    fetchMock.mockResolvedValue(reply({ access: 'no_pass' }))
    localStorage.setItem('bdb_has_score_pass', '1')
    renderButton()

    await user.click(button())

    expect(await screen.findByRole('dialog')).toBeInTheDocument()
    expect(tabs[0].close).toHaveBeenCalled()
  })

  it('gives a link to click when the browser blocks the new tab', async () => {
    const user = userEvent.setup()
    fetchMock.mockResolvedValue(reply({ access: 'granted', url: '/scores/opener' }))
    open.mockReturnValue(null)
    renderButton()

    await user.click(button())

    const link = await screen.findByRole('link', { name: 'View perusal score' })
    expect(link).toHaveAttribute('href', '/scores/opener')
    expect(link).toHaveAttribute('target', '_blank')
    expect(screen.getByText('Your browser blocked the new tab. Open your score here.')).toBeInTheDocument()
  })

  it('shows the cap message, linking to the contact form with the show filled in', async () => {
    const user = userEvent.setup()
    fetchMock.mockResolvedValue(reply({ access: 'cap_reached', limit: 15 }))
    renderButton()

    await user.click(button())

    expect(await screen.findByRole('dialog')).toHaveAccessibleDescription(
      "You've viewed 15 scores today. Come back tomorrow to see more, or contact us and we'll send what you need.",
    )
    expect(
      screen.getByRole('link', { name: "Come back tomorrow to see more, or contact us and we'll send what you need." }),
    ).toHaveAttribute('href', '/contact?interest=Show%3A%20Apex')
    expect(open).not.toHaveBeenCalled()
  })

  it('says so when the question fails', async () => {
    const user = userEvent.setup()
    fetchMock.mockRejectedValue(new Error('offline'))
    renderButton()

    await user.click(button())

    expect(await screen.findByRole('alert')).toHaveTextContent('Something went wrong. Please try again later.')
  })

  it('announces an error for a refused question, whatever it says', async () => {
    const user = userEvent.setup()
    fetchMock.mockResolvedValue(reply({ error: 'Too many requests.' }, 429))
    localStorage.setItem('bdb_has_score_pass', '1')
    renderButton()

    await user.click(button())

    expect(await screen.findByRole('alert')).toHaveTextContent('Something went wrong. Please try again later.')
    expect(tabs[0].close).toHaveBeenCalled()
    expect(screen.queryByLabelText('Your name')).not.toBeInTheDocument()
    // The pass is still good: a refusal says nothing about it.
    expect(localStorage.getItem('bdb_has_score_pass')).toBe('1')
  })

  it('is busy and disabled while the server is asked', async () => {
    const user = userEvent.setup()
    let answer: (value: unknown) => void = () => {}
    fetchMock.mockReturnValue(new Promise((resolve) => (answer = resolve)))
    renderButton()

    await user.click(button())
    expect(button()).toBeDisabled()
    expect(button()).toHaveAttribute('aria-busy', 'true')

    await act(async () => answer(reply({ access: 'granted', url: '/scores/opener' })))
    expect(button()).toBeEnabled()
    expect(button()).toHaveAttribute('aria-busy', 'false')
  })

  it('gives up on a question that is never answered and closes its tab', async () => {
    vi.useFakeTimers()
    fetchMock.mockImplementation(hang)
    localStorage.setItem('bdb_has_score_pass', '1')
    renderButton()

    fireEvent.click(button())
    await act(() => vi.advanceTimersByTimeAsync(15_000))

    expect(screen.getByRole('alert')).toHaveTextContent('Something went wrong. Please try again later.')
    expect(tabs[0].close).toHaveBeenCalled()
    vi.useRealTimers()
  })

  it('returns focus to the button when the dialog closes', async () => {
    const user = userEvent.setup()
    fetchMock.mockResolvedValue(reply({ access: 'no_pass' }))
    renderButton()
    await user.click(button())
    await screen.findByRole('dialog')

    await user.keyboard('{Escape}')

    await vi.waitFor(() => expect(button()).toHaveFocus())
  })
})

describe('the request form', () => {
  async function openForm() {
    const user = userEvent.setup()
    fetchMock.mockResolvedValueOnce(reply({ access: 'no_pass' }))
    renderButton()
    await user.click(button())
    await screen.findByRole('dialog')
    return user
  }

  it('announces every missing field and sends nothing', async () => {
    const user = await openForm()

    await user.click(submit())

    const alerts = (await screen.findAllByRole('alert')).map((el) => el.textContent)
    expect(alerts).toEqual([
      'Enter your name.',
      'Enter an email address like you@school.org.',
      'Enter your school or organization.',
      'Choose your role.',
      'Agree to the Terms of Use and Privacy Policy.',
    ])
    expect(screen.getByLabelText('Your name')).toHaveFocus()
    expect(screen.getByLabelText('Your name')).toHaveAttribute('aria-invalid', 'true')
    expect(fetchMock).toHaveBeenCalledTimes(1)
    expect(open).not.toHaveBeenCalled()
  })

  it('explains a missing spam check instead of sending', async () => {
    tokens.value = null
    const user = await openForm()
    await fillForm(user)

    await user.click(submit())

    expect(screen.getByRole('alert')).toHaveTextContent("We couldn't confirm this came from a person.")
    expect(fetchMock).toHaveBeenCalledTimes(1)
    expect(open).not.toHaveBeenCalled()

    // A slow widget, not a failed one: the message goes once it answers.
    act(() => tokens.give('late-token'))
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })

  it('sends the lead, opens the score in a new tab and closes', async () => {
    const user = await openForm()
    await fillForm(user)
    fetchMock.mockResolvedValueOnce(reply({ success: true }))

    await user.click(submit())

    await vi.waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
    const [url, init] = fetchMock.mock.calls[1]
    expect(url).toBe('/api/scores/request')
    expect(JSON.parse(init.body)).toEqual({
      name: 'Jane Doe',
      email: 'jane@school.org',
      school: 'Anytown High School',
      role: 'band_director',
      termsAgreed: true,
      turnstileToken: 'token',
      pageUrl: '/arrangements/opener',
      posthogId: 'ph-1',
    })
    expect(tabs[0].location.href).toBe(scoreUrl())
    expect(tabs[0].close).not.toHaveBeenCalled()
    expect(localStorage.getItem('bdb_has_score_pass')).toBe('1')
  })

  it('keeps the form, closes the tab and shows the reason when the server refuses', async () => {
    const user = await openForm()
    await fillForm(user)
    fetchMock.mockResolvedValueOnce(reply({ error: 'Too many submissions. Please try again later.' }, 429))

    await user.click(submit())

    expect(await screen.findByRole('alert')).toHaveTextContent('Too many submissions. Please try again later.')
    expect(tabs[0].close).toHaveBeenCalled()
    expect(screen.getByLabelText('Your name')).toHaveValue('Jane Doe')
  })

  it('sends one request for two fast submits', async () => {
    const user = await openForm()
    await fillForm(user)
    fetchMock.mockReturnValue(new Promise(() => {}))
    const form = submit().closest('form')!

    // Both before React has redrawn the button as disabled.
    act(() => {
      fireEvent.submit(form)
      fireEvent.submit(form)
    })

    await vi.waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(2)) // the access question, then one POST
    expect(open).toHaveBeenCalledTimes(1)
  })

  it.each([
    ['a server error', reply({ error: 'Something went wrong. Please try again later.' }, 500), 'Something went wrong. Please try again later.'],
    ['a failed spam check', reply({ error: 'Verification failed' }, 400), "We couldn't confirm this came from a person."],
  ])('announces %s and closes the tab', async (_name, response, message) => {
    const user = await openForm()
    await fillForm(user)
    fetchMock.mockResolvedValueOnce(response)

    await user.click(submit())

    expect(await screen.findByRole('alert')).toHaveTextContent(message)
    expect(tabs[0].close).toHaveBeenCalled()
    expect(screen.getByRole('dialog')).toBeInTheDocument()
  })

  it('gives up on a form that is never answered and closes its tab', async () => {
    const user = await openForm()
    await fillForm(user)
    fetchMock.mockImplementation(hang)
    vi.useFakeTimers()

    fireEvent.click(submit())
    await act(() => vi.advanceTimersByTimeAsync(15_000))

    expect(screen.getByRole('alert')).toHaveTextContent('Something went wrong. Please try again later.')
    expect(tabs[0].close).toHaveBeenCalled()
    expect(submit()).toBeEnabled()
    vi.useRealTimers()
  })

  it("puts the server's field errors on their fields", async () => {
    const user = await openForm()
    await fillForm(user)
    fetchMock.mockResolvedValueOnce(reply({ error: 'Bad request', details: { fieldErrors: { email: ['Invalid email address'] } } }, 400))

    await user.click(submit())

    expect(await screen.findByRole('alert')).toHaveTextContent('Invalid email address')
    expect(screen.getByLabelText('Email')).toHaveAttribute('aria-invalid', 'true')
  })
})

describe('?score= on the arrangement page', () => {
  it('opens the form for ?score=request and drops the parameter', async () => {
    window.history.replaceState(null, '', '/arrangements/opener?score=request&utm=x')
    renderButton({ readsQuery: true })

    expect(await screen.findByRole('dialog', { name: 'View perusal score' })).toBeInTheDocument()
    expect(screen.getByLabelText('Your name')).toBeInTheDocument()
    expect(window.location.search).toBe('?utm=x')
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it('shows the cap message for ?score=limit', async () => {
    window.history.replaceState(null, '', '/arrangements/opener?score=limit')
    renderButton({ readsQuery: true, showTitle: undefined })

    expect(await screen.findByRole('dialog')).toHaveAccessibleDescription(/You've viewed 15 scores today\./)
    expect(screen.getByRole('link', { name: /contact us/ })).toHaveAttribute('href', '/contact?interest=Arrangement%3A%20Opener')
  })

  it('is left alone by a button that does not read the query', async () => {
    window.history.replaceState(null, '', '/shows/apex?score=request')
    renderButton()
    // The reading button acts a tick after mounting, so wait longer than that.
    await act(() => new Promise((resolve) => setTimeout(resolve, 10)))
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })
})
