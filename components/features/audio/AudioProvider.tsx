'use client'

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, useSyncExternalStore, type ReactNode } from 'react'
import { getImageProps } from 'next/image'
import { trackClientEvent, type AudioEventProperties } from '@/lib/observability/track'

export interface AudioTrack {
  src: string
  title: string
  showTitle?: string
  arrangementId?: string | number
  /** Cover art for the global player bar. */
  imageUrl?: string
}

/** Stable functions; reading this context never re-renders on playback changes. */
export interface AudioActions {
  /**
   * Play `track` (or resume the loaded one when omitted). `queue` is the list
   * the track belongs to; when the track ends the next one in it plays.
   */
  play: (track?: AudioTrack, queue?: AudioTrack[]) => void
  /** Load `track` without playing it. */
  cue: (track: AudioTrack, queue?: AudioTrack[]) => void
  /** Unload `src` if it was only cued (never played). Players call this on unmount. */
  release: (src: string) => void
  pause: () => void
  toggle: () => void
  /** Play the previous / next track in the loaded track's queue (no-op at either end). */
  previous: () => void
  next: () => void
  seek: (time: number) => void
  setVolume: (volume: number) => void
  setMuted: (muted: boolean) => void
}

/** Changes on play/pause/track/volume, never on `timeupdate`. */
export interface AudioState {
  /** The loaded track (playing or paused); null until something is played or cued. */
  track: AudioTrack | null
  /** The list `track` belongs to (just `[track]` when none was given). */
  queue: AudioTrack[]
  playing: boolean
  volume: number
  muted: boolean
  /** Increments on every `play` event; lets the bar react to "playback started". */
  playId: number
  /** True once anything has been played. Players only cue their first track before that. */
  started: boolean
}

interface TimeStore {
  subscribe: (onChange: () => void) => () => void
  getCurrentTime: () => number
  getDuration: () => number
}

const ActionsContext = createContext<AudioActions | null>(null)
const StateContext = createContext<AudioState | null>(null)
const TimeContext = createContext<TimeStore | null>(null)

const TIME_EVENTS = ['timeupdate', 'durationchange', 'loadedmetadata', 'seeked', 'emptied', 'ended'] as const

function audioEventProperties(track: AudioTrack): AudioEventProperties {
  return { title: track.title, showTitle: track.showTitle ?? null, arrangementId: track.arrangementId ?? null }
}

const hasMediaSession = () => typeof navigator !== 'undefined' && 'mediaSession' in navigator

/** Lock-screen / Control Center artwork, through the image optimizer: covers can be several MB. */
function artworkFor(imageUrl: string | undefined): MediaImage[] {
  if (!imageUrl?.trim()) return []
  try {
    const { props } = getImageProps({ src: imageUrl, alt: '', width: 256, height: 256 })
    return [{ src: props.src, sizes: '256x256' }]
  } catch {
    return []
  }
}

/** Title, show and artwork for the OS media controls (lock screen, Control Center, headsets). */
function setMediaMetadata(track: AudioTrack | null) {
  if (!hasMediaSession() || typeof MediaMetadata === 'undefined') return
  navigator.mediaSession.metadata = track
    ? new MediaMetadata({
        title: track.title,
        artist: track.showTitle ?? 'Bright Designs',
        album: 'Bright Designs',
        artwork: artworkFor(track.imageUrl),
      })
    : null
}

/**
 * Owns the site's single <audio> element. It lives in the root layout, so
 * playback survives client-side navigation; every player on a page is a
 * control bound to this provider.
 *
 * Three contexts so that `timeupdate` (about 4 per second) re-renders only
 * the components that show the time: actions (stable), state (slow) and a
 * time store read through `useAudioTime`.
 */
export function AudioProvider({ children }: { children: ReactNode }) {
  const audioRef = useRef<HTMLAudioElement>(null)
  const queueRef = useRef<AudioTrack[]>([])
  const trackRef = useRef<AudioTrack | null>(null)
  const startedRef = useRef(false)
  /** src of the last track counted as `audio.played`; resuming it is not a new play. */
  const playedSrcRef = useRef<string | null>(null)
  const [track, setTrack] = useState<AudioTrack | null>(null)
  const [queue, setQueue] = useState<AudioTrack[]>([])
  const [playing, setPlaying] = useState(false)
  const [volume, setVolume] = useState(0.8)
  const [muted, setMuted] = useState(false)
  const [playId, setPlayId] = useState(0)

  // Time is copied from the element on its media events and after a seek, then
  // listeners are notified. Snapshots must not read the element live: Safari's
  // currentTime advances between React's reads in one render, and a snapshot
  // that never holds still makes React re-render until it throws (#185).
  const [timeStore] = useState<TimeStore & { emit: () => void }>(() => {
    const listeners = new Set<() => void>()
    let currentTime = 0
    let duration = 0
    return {
      subscribe(onChange) {
        listeners.add(onChange)
        return () => listeners.delete(onChange)
      },
      emit() {
        const audio = audioRef.current
        currentTime = audio && !audio.ended ? audio.currentTime : 0
        const d = audio?.duration
        duration = d !== undefined && Number.isFinite(d) ? d : 0
        listeners.forEach((listener) => listener())
      },
      getCurrentTime: () => currentTime,
      getDuration: () => duration,
    }
  })

  const load = useCallback((next: AudioTrack, queue?: AudioTrack[]) => {
    const audio = audioRef.current
    if (!audio) return
    queueRef.current = queue ?? [next]
    trackRef.current = next
    setTrack(next)
    setQueue(queueRef.current)
    setMediaMetadata(next)
    if (audio.getAttribute('src') !== next.src) {
      audio.src = next.src
      timeStore.emit()
    }
  }, [timeStore])

  const play = useCallback((next?: AudioTrack, queue?: AudioTrack[]) => {
    const audio = audioRef.current
    if (!audio) return
    if (next) load(next, queue)
    if (!audio.getAttribute('src')) return
    audio.play()?.catch((error: unknown) => {
      // A newer load() or pause() interrupted this play(); not a failure.
      if (error instanceof Error && error.name === 'AbortError') return
      setPlaying(false)
    })
  }, [load])

  const cue = useCallback((next: AudioTrack, queue?: AudioTrack[]) => {
    audioRef.current?.pause()
    load(next, queue)
  }, [load])

  const release = useCallback((src: string) => {
    const audio = audioRef.current
    if (!audio || startedRef.current || trackRef.current?.src !== src) return
    trackRef.current = null
    queueRef.current = []
    audio.removeAttribute('src')
    setTrack(null)
    setQueue([])
    setMediaMetadata(null)
    timeStore.emit()
  }, [timeStore])

  const pause = useCallback(() => audioRef.current?.pause(), [])

  const toggle = useCallback(() => {
    const audio = audioRef.current
    if (!audio) return
    if (audio.paused) play()
    else audio.pause()
  }, [play])

  const step = useCallback((delta: number) => {
    const queue = queueRef.current
    const index = queue.findIndex((t) => t.src === trackRef.current?.src)
    const target = index >= 0 ? queue[index + delta] : undefined
    if (target) play(target, queue)
  }, [play])
  const previous = useCallback(() => step(-1), [step])
  const next = useCallback(() => step(1), [step])

  const seek = useCallback((time: number) => {
    const audio = audioRef.current
    if (!audio) return
    const max = Number.isFinite(audio.duration) && audio.duration > 0 ? audio.duration : Infinity
    audio.currentTime = Math.min(Math.max(time, 0), max)
    timeStore.emit()
  }, [timeStore])

  useEffect(() => {
    const audio = audioRef.current
    if (!audio) return
    const onPlay = () => {
      startedRef.current = true
      const current = trackRef.current
      if (current && playedSrcRef.current !== current.src) {
        playedSrcRef.current = current.src
        trackClientEvent('audio.played', audioEventProperties(current))
      }
      setPlaying(true)
      setPlayId((n) => n + 1)
    }
    const onPause = () => setPlaying(false)
    const onTime = () => timeStore.emit()
    const onEnded = () => {
      setPlaying(false)
      if (trackRef.current) trackClientEvent('audio.completed', audioEventProperties(trackRef.current))
      // Replaying a finished track counts as a new play.
      playedSrcRef.current = null
      const queue = queueRef.current
      const index = queue.findIndex((t) => t.src === audio.getAttribute('src'))
      const next = index >= 0 ? queue[index + 1] : undefined
      if (next) play(next, queue)
    }
    audio.addEventListener('play', onPlay)
    audio.addEventListener('pause', onPause)
    audio.addEventListener('ended', onEnded)
    for (const type of TIME_EVENTS) audio.addEventListener(type, onTime)
    return () => {
      audio.removeEventListener('play', onPlay)
      audio.removeEventListener('pause', onPause)
      audio.removeEventListener('ended', onEnded)
      for (const type of TIME_EVENTS) audio.removeEventListener(type, onTime)
    }
  }, [play, timeStore])

  // OS media controls. Handlers go through the same actions as the on-page buttons.
  useEffect(() => {
    if (!hasMediaSession()) return
    const session = navigator.mediaSession
    const handlers: [MediaSessionAction, MediaSessionActionHandler][] = [
      ['play', () => play()],
      ['pause', () => pause()],
      ['previoustrack', () => previous()],
      ['nexttrack', () => next()],
      ['seekto', (details) => { if (details.seekTime !== undefined) seek(details.seekTime) }],
    ]
    for (const [action, handler] of handlers) {
      try { session.setActionHandler(action, handler) } catch { /* action not supported here */ }
    }
    return () => {
      for (const [action] of handlers) {
        try { session.setActionHandler(action, null) } catch { /* ignore */ }
      }
    }
  }, [play, pause, previous, next, seek])

  useEffect(() => {
    if (hasMediaSession()) navigator.mediaSession.playbackState = track ? (playing ? 'playing' : 'paused') : 'none'
  }, [track, playing])

  useEffect(() => {
    if (audioRef.current) audioRef.current.volume = muted ? 0 : volume
  }, [volume, muted])

  const actions = useMemo<AudioActions>(
    () => ({ play, cue, release, pause, toggle, previous, next, seek, setVolume, setMuted }),
    [play, cue, release, pause, toggle, previous, next, seek],
  )
  const state = useMemo<AudioState>(
    () => ({ track, queue, playing, volume, muted, playId, started: playId > 0 }),
    [track, queue, playing, volume, muted, playId],
  )

  return (
    <ActionsContext.Provider value={actions}>
      <StateContext.Provider value={state}>
        <TimeContext.Provider value={timeStore}>
          {children}
          <audio ref={audioRef} preload="metadata" className="hidden" data-testid="site-audio" />
        </TimeContext.Provider>
      </StateContext.Provider>
    </ActionsContext.Provider>
  )
}

function required<T>(value: T | null, hook: string): T {
  if (!value) throw new Error(`${hook} must be used within an AudioProvider`)
  return value
}

export function useAudioActions(): AudioActions {
  return required(useContext(ActionsContext), 'useAudioActions')
}

export function useAudioState(): AudioState {
  return required(useContext(StateContext), 'useAudioState')
}

/** Current time and duration in seconds; re-renders on every `timeupdate`. */
export function useAudioTime(): { currentTime: number; duration: number } {
  const store = required(useContext(TimeContext), 'useAudioTime')
  const currentTime = useSyncExternalStore(store.subscribe, store.getCurrentTime, () => 0)
  const duration = useSyncExternalStore(store.subscribe, store.getDuration, () => 0)
  return { currentTime, duration }
}
