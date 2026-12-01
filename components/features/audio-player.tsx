"use client"

import React, { useEffect, useMemo, useRef, useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import * as SliderPrimitive from "@radix-ui/react-slider"
import { Play, Pause, Volume2, VolumeX, Download, SkipBack, SkipForward } from "lucide-react"
import { Waveform } from "@/components/ui/waveform"
import { playerTime } from '@/lib/display'
import {
  useAudioActions,
  useAudioState,
  useAudioTime,
  type AudioTrack as PlayableTrack,
} from "@/components/features/audio/AudioProvider"

export interface AudioTrack {
  id: string
  title: string
  duration?: string
  description?: string
  type?: string
  url: string
  imageUrl?: string
}

interface AudioPlayerComponentProps {
  tracks: AudioTrack[]
  title?: string
  className?: string
  compact?: boolean
  onPreviousTrack?: () => void // Callback for previous track navigation
  onNextTrack?: () => void // Callback for next track navigation
  showNavigation?: boolean // Show previous/next buttons
  allowDownload?: boolean // Allow downloading the audio file
  showTitle?: string // Show these tracks belong to (shown in analytics/bar metadata)
}

export const toPlayable = (track: AudioTrack, showTitle?: string): PlayableTrack => ({
  src: track.url,
  title: track.title,
  showTitle,
  arrangementId: track.id,
  imageUrl: track.imageUrl,
})

/**
 * The ui Slider puts no name on its thumb (the element with role="slider"),
 * so screen readers read "slider 0". This one names it and uses a 24 px thumb.
 */
function LabeledSlider({ label, valueText, className, ...props }: React.ComponentPropsWithoutRef<typeof SliderPrimitive.Root> & {
  label: string
  valueText?: string
}) {
  return (
    <SliderPrimitive.Root
      className={`relative flex w-full h-6 touch-none select-none items-center ${className ?? ""}`}
      {...props}
    >
      <SliderPrimitive.Track className="relative h-2 w-full grow overflow-hidden rounded-full bg-secondary">
        <SliderPrimitive.Range className="absolute h-full bg-action" />
      </SliderPrimitive.Track>
      <SliderPrimitive.Thumb
        aria-label={label}
        aria-valuetext={valueText}
        className="block h-6 w-6 rounded-full border-2 border-brand-midnight bg-background ring-offset-background transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
      />
    </SliderPrimitive.Root>
  )
}

function Progress({ currentTime, duration, compact, onSeek }: {
  currentTime: number
  duration: number
  compact: boolean
  onSeek?: (time: number) => void
}) {
  return (
    <div className={compact ? "mb-2" : "mb-4"}>
      <LabeledSlider
        label="Seek"
        valueText={`${playerTime(currentTime)} of ${playerTime(duration)}`}
        value={[currentTime]}
        max={duration || 100}
        step={0.1}
        onValueChange={(value) => onSeek?.(value[0])}
        className="cursor-pointer"
      />
      <div className="flex justify-between text-xs text-muted-foreground mt-1">
        <span>{playerTime(currentTime)}</span>
        <span>{playerTime(duration)}</span>
      </div>
    </div>
  )
}

/**
 * One button that plays a page's whole queue from the top (or pauses/resumes
 * it once one of its tracks is loaded). For a page's first screen, where the
 * full player sits further down.
 */
export function PlayQueueButton({ tracks, showTitle, label, className, variant = "default" }: {
  tracks: AudioTrack[]
  showTitle?: string
  label: string
  className?: string
  variant?: "default" | "outline"
}) {
  const { play, toggle } = useAudioActions()
  const { track, playing } = useAudioState()
  const queue = useMemo(() => tracks.map((t) => toPlayable(t, showTitle)), [tracks, showTitle])
  const isMine = track !== null && queue.some((q) => q.src === track.src)
  const isPlaying = isMine && playing
  if (queue.length === 0) return null
  return (
    <Button
      type="button"
      size="lg"
      variant={variant}
      className={className}
      onClick={() => (isMine ? toggle() : play(queue[0], queue))}
    >
      {isPlaying ? <Pause className="w-4 h-4 mr-2 fill-current" aria-hidden="true" /> : <Play className="w-4 h-4 mr-2 fill-current" aria-hidden="true" />}
      {isPlaying ? "Pause" : label}
    </Button>
  )
}

/** The only part of a page player that re-renders on `timeupdate`. */
function LiveProgress({ compact }: { compact: boolean }) {
  const { currentTime, duration } = useAudioTime()
  const { seek } = useAudioActions()
  return <Progress currentTime={currentTime} duration={duration} compact={compact} onSeek={seek} />
}

/**
 * Track list and controls for one page's audio. Playback happens in the
 * site-wide AudioProvider (one <audio> element in the root layout), so this
 * component only reflects and drives that shared state.
 */
export function AudioPlayerComponent({
  tracks,
  title,
  className,
  compact = false,
  onPreviousTrack,
  onNextTrack,
  showNavigation = false,
  allowDownload = true,
  showTitle,
}: AudioPlayerComponentProps) {
  const actions = useAudioActions()
  const audio = useAudioState()
  const [selectedTrack, setSelectedTrack] = useState(0)

  const queue = useMemo(() => tracks.map((t) => toPlayable(t, showTitle)), [tracks, showTitle])
  const loadedIndex = audio.track ? tracks.findIndex((t) => t.url === audio.track?.src) : -1
  const isMine = loadedIndex >= 0
  const currentTrack = isMine ? loadedIndex : selectedTrack
  const currentTrackData = tracks[currentTrack]
  const isPlaying = isMine && audio.playing
  const volume = audio.volume
  const isMuted = audio.muted

  // Until anything has played, the global bar shows this page's first track,
  // as it did when it scanned the page for <audio> elements. The cue is
  // released when the player unmounts so the next page can cue its own.
  const { started } = audio
  const { cue, release } = actions
  const hasLoaded = audio.track !== null
  // The track this player last cued (not played); released on unmount.
  const cuedSrc = useRef<string | null>(null)
  const cueTrack = (index: number) => {
    cuedSrc.current = queue[index].src
    cue(queue[index], queue)
  }
  useEffect(() => {
    if (started || hasLoaded || !queue[0]) return
    cuedSrc.current = queue[0].src
    cue(queue[0], queue)
  }, [started, hasLoaded, queue, cue])
  useEffect(() => {
    const cued = cuedSrc
    return () => {
      if (cued.current) release(cued.current)
    }
  }, [release])

  const togglePlayPause = () => {
    if (isMine) {
      actions.toggle()
    } else if (currentTrackData) {
      actions.play(queue[currentTrack], queue)
    }
  }

  const handleVolumeChange = (value: number[]) => {
    const newVolume = value[0]
    actions.setVolume(newVolume)
    actions.setMuted(newVolume === 0)
  }

  const toggleMute = () => {
    actions.setMuted(!isMuted)
  }

  const handleTrackChange = (index: number, autoPlay: boolean = false) => {
    setSelectedTrack(index)
    if (autoPlay) {
      actions.play(queue[index], queue)
    } else if (isMine) {
      cueTrack(index)
    }
  }

  const handlePreviousTrack = () => {
    if (onPreviousTrack) {
      onPreviousTrack()
    } else if (currentTrack > 0) {
      handleTrackChange(currentTrack - 1, isPlaying)
    }
  }

  const handleNextTrack = () => {
    if (onNextTrack) {
      onNextTrack()
    } else if (currentTrack < tracks.length - 1) {
      handleTrackChange(currentTrack + 1, isPlaying)
    }
  }

  if (!tracks || tracks.length === 0) {
    if (compact) {
      return <p className="text-muted-foreground text-sm">No audio available</p>
    }
    return (
      <Card className={className}>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Volume2 className="w-5 h-5" />
            Audio Preview
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-muted-foreground text-center py-4">No audio files available</p>
        </CardContent>
      </Card>
    )
  }

  const playerContent = (
    <div className={compact ? "space-y-3 flex-1 flex flex-col" : "space-y-4"}>
      {/* Track List - Simple and clean */}
      {tracks.length > 1 && !compact && (
        <div className="space-y-2">
          <h4 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2">
            Tracks
          </h4>
          <div className="space-y-1">
            {tracks.map((track, index) => (
              <button
                key={track.id}
                onClick={() => handleTrackChange(index)}
                className={`w-full text-left flex items-center gap-3 p-3 rounded-lg transition-colors ${
                  currentTrack === index
                    ? "bg-action/10 border border-action/20"
                    : "hover:bg-muted/50 border border-transparent"
                }`}
              >
                <div className="w-8 h-8 flex items-center justify-center flex-shrink-0 rounded-full bg-muted">
                  {currentTrack === index && isPlaying ? (
                    <Pause className="w-4 h-4 text-brand-midnight" />
                  ) : (
                    <Play className="w-4 h-4 text-muted-foreground" />
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="text-sm font-medium truncate">
                    {track.title}
                  </div>
                  {track.description && (
                    <p className="text-xs text-muted-foreground truncate mt-0.5">
                      {track.description}
                    </p>
                  )}
                </div>
                {track.duration && (
                  <span className="text-xs text-muted-foreground flex-shrink-0">
                    {track.duration}
                  </span>
                )}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Compact track list for compact mode */}
      {tracks.length > 1 && compact && (
        <div className="space-y-1">
          <h4 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2">
            {tracks.length} Tracks
          </h4>
          <div className="space-y-1">
            {tracks.map((track, index) => (
              <button
                key={track.id}
                onClick={() => handleTrackChange(index, true)}
                className={`w-full min-h-11 text-left flex items-center gap-3 px-2 py-1.5 rounded transition-colors text-sm ${
                  currentTrack === index
                    ? "bg-action/10 border border-action/20"
                    : "hover:bg-muted/50 border border-transparent"
                }`}
              >
                <div className="w-8 h-8 flex items-center justify-center flex-shrink-0 rounded-full bg-muted">
                  {currentTrack === index && isPlaying ? (
                    <Pause className="w-4 h-4 text-brand-midnight" />
                  ) : (
                    <Play className="w-4 h-4 text-muted-foreground" />
                  )}
                </div>
                <div className="flex-1 min-w-0 truncate font-medium">
                  {track.title}
                </div>
                {track.duration && (
                  <span className="text-xs text-muted-foreground flex-shrink-0">{track.duration}</span>
                )}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Main Player Controls */}
      <div className={compact ? "" : "border-t pt-4"}>
        {!compact && currentTrackData && (
          <div className="mb-4">
            <h4 className="font-semibold text-lg mb-1">{currentTrackData.title}</h4>
            {currentTrackData.description && (
              <p className="text-sm text-muted-foreground">{currentTrackData.description}</p>
            )}
          </div>
        )}

        {/* Current Track Info (compact mode) */}
        {compact && currentTrackData && (
          <div className="mb-2">
            <h4 className="font-semibold text-sm mb-0.5 truncate">{currentTrackData.title}</h4>
            {currentTrackData.description && (
              <p className="text-xs text-muted-foreground truncate">{currentTrackData.description}</p>
            )}
          </div>
        )}

        {/* Progress Bar */}
        {isMine ? (
          <LiveProgress compact={compact} />
        ) : (
          <Progress currentTime={0} duration={0} compact={compact} />
        )}

        {/* Main Controls Row */}
        <div className={`flex items-center ${compact ? 'gap-2' : 'gap-4'} ${compact ? 'justify-between' : 'justify-between'}`}>
          {/* Navigation and Play Controls */}
          <div className="flex items-center gap-2">
            {/* Previous Track Button */}
            {showNavigation && tracks.length > 1 && (
              <Button
                variant="ghost"
                size="icon"
                className="h-10 w-10"
                onClick={handlePreviousTrack}
                disabled={currentTrack === 0}
                aria-label="Previous track"
              >
                <SkipBack className="w-5 h-5" />
              </Button>
            )}
            
            {/* Play/Pause Button */}
            <Button
              variant="default"
              size="icon"
              className={compact ? "h-11 w-11 rounded-full" : "h-12 w-12 rounded-full"}
              onClick={togglePlayPause}
              aria-label={isPlaying ? 'Pause' : 'Play'}
            >
              {isPlaying ? (
                <Pause className={compact ? "w-4 h-4 fill-current" : "w-5 h-5 fill-current"} />
              ) : (
                <Play className={compact ? "w-4 h-4 fill-current ml-0.5" : "w-5 h-5 fill-current ml-0.5"} />
              )}
            </Button>

            {/* Next Track Button */}
            {showNavigation && tracks.length > 1 && (
              <Button
                variant="ghost"
                size="icon"
                className="h-10 w-10"
                onClick={handleNextTrack}
                disabled={currentTrack === tracks.length - 1}
                aria-label="Next track"
              >
                <SkipForward className="w-5 h-5" />
              </Button>
            )}
          </div>

          {/* Volume Control. Hidden on phones and touch screens: iOS ignores it; the hardware buttons do this. */}
          <div className={`hidden sm:flex items-center gap-2 [@media(pointer:coarse)]:hidden ${compact ? 'flex-1 max-w-[150px]' : 'flex-1 max-w-[200px]'}`}>
            <Button
              variant="ghost"
              size="icon"
              className={compact ? "h-7 w-7 flex-shrink-0" : "h-8 w-8 flex-shrink-0"}
              onClick={toggleMute}
              aria-label={isMuted || volume === 0 ? 'Unmute' : 'Mute'}
            >
              {isMuted || volume === 0 ? (
                <VolumeX className={compact ? "w-3.5 h-3.5" : "w-4 h-4"} />
              ) : (
                <Volume2 className={compact ? "w-3.5 h-3.5" : "w-4 h-4"} />
              )}
            </Button>
            <LabeledSlider
              label="Volume"
              valueText={`${Math.round((isMuted ? 0 : volume) * 100)}%`}
              value={[isMuted ? 0 : volume]}
              max={1}
              step={0.01}
              onValueChange={handleVolumeChange}
              className={compact ? "flex-1 min-w-[60px]" : "flex-1"}
            />
          </div>

          {/* Download Button */}
          {currentTrackData && !compact && allowDownload && (
            <Button 
              variant="outline" 
              size="sm"
              asChild
            >
              <a 
                href={currentTrackData.url} 
                download={`${currentTrackData.title || 'audio'}.mp3`}
                className="flex items-center gap-2"
              >
                <Download className="w-4 h-4" />
                <span className="hidden sm:inline">Download</span>
              </a>
            </Button>
          )}
        </div>
      </div>
    </div>
  )

  if (compact) {
    return (
      <Card className={`${className} h-full flex flex-col`}>
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-2 text-lg">
            {isPlaying ? (
              <Waveform isPlaying={true} className="text-brand-midnight" />
            ) : (
              <Volume2 className="w-5 h-5" />
            )}
            {title || "Audio Preview"}
          </CardTitle>
        </CardHeader>
        <CardContent className="pt-0 flex-1 flex flex-col">
          {playerContent}
        </CardContent>
      </Card>
    )
  }

  return (
    <Card className={className}>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          {isPlaying ? (
            <Waveform isPlaying={true} className="text-brand-midnight" />
          ) : (
            <Volume2 className="w-5 h-5" />
          )}
          {title || "Audio Preview"}
        </CardTitle>
      </CardHeader>
      <CardContent>
        {playerContent}
      </CardContent>
    </Card>
  )
}

