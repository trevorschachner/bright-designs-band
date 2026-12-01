import { act, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { AudioProvider, useAudioState } from '@/components/features/audio/AudioProvider'
import { AudioPlayerComponent } from '@/components/features/audio-player'
import { ShowParts, type ShowPart } from '../[slug]/show-parts'

vi.mock('@/lib/observability/track', () => ({ trackClientEvent: vi.fn() }))

// jsdom has no media pipeline: play()/pause() flip `paused` and fire the events.
const paused = new WeakMap<HTMLMediaElement, boolean>()
beforeEach(() => {
  vi.spyOn(HTMLMediaElement.prototype, 'paused', 'get').mockImplementation(function (this: HTMLMediaElement) {
    return paused.get(this) ?? true
  })
  vi.spyOn(HTMLMediaElement.prototype, 'play').mockImplementation(function (this: HTMLMediaElement) {
    paused.set(this, false)
    this.dispatchEvent(new Event('play'))
    return Promise.resolve()
  })
  vi.spyOn(HTMLMediaElement.prototype, 'pause').mockImplementation(function (this: HTMLMediaElement) {
    if (paused.get(this) ?? true) return
    paused.set(this, true)
    this.dispatchEvent(new Event('pause'))
  })
  vi.spyOn(HTMLMediaElement.prototype, 'load').mockImplementation(() => {})
  vi.stubGlobal('ResizeObserver', class { observe() {} unobserve() {} disconnect() {} })
})
afterEach(() => {
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})

const part = (id: number, title: string): ShowPart => ({
  id,
  slug: `part-${id}`,
  title,
  composer: null,
  meta: '',
  credits: null,
  description: null,
  pieces: [],
  track: { id: String(id), title, url: `/audio/${id}.mp3` },
})
const opener = part(1, 'Opener')
const ballad = part(2, 'Ballad')

function Loaded() {
  const { track, queue } = useAudioState()
  return <output data-testid="loaded">{`${track?.src ?? ''}|${queue.length}`}</output>
}

describe('ShowParts', () => {
  it("takes over a track another player cued alone, so it runs on into the next part", () => {
    // The arrangement page: its own player cues this part as a one-track
    // queue, and "The full show" lists it with its siblings.
    render(
      <AudioProvider>
        <AudioPlayerComponent tracks={[opener.track!]} showTitle="Gargoyle" />
        <ShowParts parts={[opener, ballad]} showTitle="Gargoyle" compact currentId={1} />
        <Loaded />
      </AudioProvider>,
    )
    expect(screen.getByTestId('loaded').textContent).toBe('/audio/1.mp3|1')

    fireEvent.click(screen.getByRole('button', { name: 'Play Opener' }))
    expect(screen.getByTestId('loaded').textContent).toBe('/audio/1.mp3|2')

    act(() => {
      document.querySelector('audio')!.dispatchEvent(new Event('ended'))
    })
    expect(screen.getByTestId('loaded').textContent).toBe('/audio/2.mp3|2')
  })

  it('pauses the playing part and keeps the list as the queue', () => {
    render(
      <AudioProvider>
        <ShowParts parts={[opener, ballad]} showTitle="Gargoyle" />
        <Loaded />
      </AudioProvider>,
    )
    fireEvent.click(screen.getByRole('button', { name: 'Play Ballad' }))
    fireEvent.click(screen.getByRole('button', { name: 'Pause Ballad' }))
    expect(screen.getByRole('button', { name: 'Play Ballad' })).toBeTruthy()
    expect(screen.getByTestId('loaded').textContent).toBe('/audio/2.mp3|2')
  })
})
