import { useEffect } from 'react';
import { act, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import {
  AudioProvider,
  useAudioActions,
  useAudioState,
  useAudioTime,
  type AudioTrack,
} from '@/components/features/audio/AudioProvider';
import { ArrangementResults } from '@/components/features/catalog/ArrangementResults';
import type { ArrangementListItem } from '@/lib/services/arrangements';
import { AudioPlayerComponent } from '@/components/features/audio-player';
import { GlobalAudioPlayerBar } from '@/components/features/global-audio-player-bar';

const trackClientEvent = vi.hoisted(() => vi.fn());
vi.mock('@/lib/observability/track', () => ({ trackClientEvent }));
const route = vi.hoisted(() => ({ pathname: '/' }));
vi.mock('next/navigation', () => ({ usePathname: () => route.pathname }));

// jsdom has no media pipeline: model paused/currentTime/duration per element
// and make play()/pause() fire the events a browser would.
const media = new WeakMap<HTMLMediaElement, { paused: boolean; time: number; duration: number }>();
const stateOf = (el: HTMLMediaElement) => {
  let s = media.get(el);
  if (!s) media.set(el, (s = { paused: true, time: 0, duration: NaN }));
  return s;
};

beforeEach(() => {
  vi.spyOn(HTMLMediaElement.prototype, 'paused', 'get').mockImplementation(function (this: HTMLMediaElement) {
    return stateOf(this).paused;
  });
  vi.spyOn(HTMLMediaElement.prototype, 'duration', 'get').mockImplementation(function (this: HTMLMediaElement) {
    return stateOf(this).duration;
  });
  vi.spyOn(HTMLMediaElement.prototype, 'currentTime', 'get').mockImplementation(function (this: HTMLMediaElement) {
    return stateOf(this).time;
  });
  vi.spyOn(HTMLMediaElement.prototype, 'currentTime', 'set').mockImplementation(function (this: HTMLMediaElement, t: number) {
    stateOf(this).time = t;
  });
  vi.spyOn(HTMLMediaElement.prototype, 'play').mockImplementation(function (this: HTMLMediaElement) {
    stateOf(this).paused = false;
    this.dispatchEvent(new Event('play'));
    return Promise.resolve();
  });
  vi.spyOn(HTMLMediaElement.prototype, 'pause').mockImplementation(function (this: HTMLMediaElement) {
    const s = stateOf(this);
    if (s.paused) return;
    s.paused = true;
    this.dispatchEvent(new Event('pause'));
  });
  vi.spyOn(HTMLMediaElement.prototype, 'load').mockImplementation(() => {});
  // Radix Slider measures itself; the bar reads a media query.
  vi.stubGlobal('ResizeObserver', class { observe() {} unobserve() {} disconnect() {} });
  vi.stubGlobal('matchMedia', (query: string) => ({
    matches: false, media: query, addEventListener() {}, removeEventListener() {},
  }));
});

afterEach(() => {
  route.pathname = '/';
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

const intro: AudioTrack = { src: '/audio/intro.mp3', title: 'Intro', showTitle: 'True North', arrangementId: 1 };
const ballad: AudioTrack = { src: '/audio/ballad.mp3', title: 'Ballad', showTitle: 'True North', arrangementId: 2 };

type Actions = ReturnType<typeof useAudioActions>;
// The probe hands the actions to the test after each commit and prints the
// state and time it sees.
const probe: { api?: Actions } = {};
function Probe() {
  const actions = useAudioActions();
  const state = useAudioState();
  const time = useAudioTime();
  useEffect(() => {
    probe.api = actions;
  });
  return (
    <output data-testid="state">
      {JSON.stringify({ src: state.track?.src ?? null, playing: state.playing, time: time.currentTime, duration: time.duration })}
    </output>
  );
}
const api = new Proxy({} as Actions, { get: (_, key) => probe.api![key as keyof Actions] });

const catalogRow = (id: number, title: string, url: string): ArrangementListItem => ({
  id, slug: `slug-${id}`, title, composer: null, durationSeconds: 120,
  files: [{ id, fileType: 'audio', url }], showArrangements: [],
});
const state = () => JSON.parse(screen.getByTestId('state').textContent!);
const audioEl = () => document.querySelector('audio') as HTMLAudioElement;

describe('AudioProvider', () => {
  it('renders exactly one <audio> element for the provider, two players, catalog rows and the bar', () => {
    render(
      <AudioProvider>
        <AudioPlayerComponent tracks={[{ id: '1', title: 'Intro', url: intro.src }]} />
        <AudioPlayerComponent tracks={[{ id: '2', title: 'Ballad', url: ballad.src }]} compact />
        <ArrangementResults items={[catalogRow(7, 'Finale', '/audio/finale.mp3'), catalogRow(8, 'Opener', '/audio/opener.mp3')]} />
        <GlobalAudioPlayerBar />
      </AudioProvider>,
    );
    expect(document.querySelectorAll('audio')).toHaveLength(1);
  });

  it('plays catalog rows through the shared element', () => {
    render(
      <AudioProvider>
        <Probe />
        <ArrangementResults items={[catalogRow(7, 'Finale', '/audio/finale.mp3')]} />
      </AudioProvider>,
    );
    // The table (sm and up) and the compact row both render a button.
    fireEvent.click(screen.getAllByRole('button', { name: 'Play Finale' })[0]);
    expect(audioEl().getAttribute('src')).toBe('/audio/finale.mp3');
    expect(state().playing).toBe(true);
    fireEvent.click(screen.getAllByRole('button', { name: 'Pause Finale' })[0]);
    expect(state().playing).toBe(false);
    expect(document.querySelectorAll('audio')).toHaveLength(1);
  });

  it('does not re-render action/state-only consumers on timeupdate', () => {
    // Counted in effects: each committed render of the consumer runs one.
    const renders = { slow: 0, time: 0 };
    function SlowConsumer() {
      useAudioActions();
      useAudioState();
      useEffect(() => {
        renders.slow += 1;
      });
      return null;
    }
    function TimeConsumer() {
      useAudioTime();
      useEffect(() => {
        renders.time += 1;
      });
      return null;
    }
    render(
      <AudioProvider>
        <Probe />
        <SlowConsumer />
        <TimeConsumer />
      </AudioProvider>,
    );
    act(() => api.play(intro));
    const slowBefore = renders.slow;
    const timeBefore = renders.time;
    act(() => {
      for (const t of [1, 2, 3]) {
        stateOf(audioEl()).time = t;
        audioEl().dispatchEvent(new Event('timeupdate'));
      }
    });
    expect(state().time).toBe(3);
    expect(renders.slow).toBe(slowBefore);
    expect(renders.time).toBeGreaterThan(timeBefore);
  });

  it('moves through play, pause and seek', () => {
    render(<AudioProvider><Probe /></AudioProvider>);
    expect(state()).toEqual({ src: null, playing: false, time: 0, duration: 0 });

    act(() => api.play(intro));
    expect(HTMLMediaElement.prototype.play).toHaveBeenCalledTimes(1);
    expect(audioEl().getAttribute('src')).toBe(intro.src);
    expect(state()).toMatchObject({ src: intro.src, playing: true });

    act(() => api.pause());
    expect(state().playing).toBe(false);

    act(() => api.toggle());
    expect(state().playing).toBe(true);

    act(() => api.seek(42));
    expect(audioEl().currentTime).toBe(42);
    expect(state().time).toBe(42);

    act(() => api.seek(-5));
    expect(state().time).toBe(0);

    // Switching tracks reuses the same element.
    const before = audioEl();
    act(() => {
      api.play(ballad);
      stateOf(audioEl()).time = 0;
      audioEl().dispatchEvent(new Event('emptied'));
    });
    expect(audioEl()).toBe(before);
    expect(audioEl().getAttribute('src')).toBe(ballad.src);
    expect(state()).toMatchObject({ src: ballad.src, playing: true, time: 0 });
  });

  it('updates currentTime and duration from media events', () => {
    render(<AudioProvider><Probe /></AudioProvider>);
    act(() => api.play(intro));
    const el = audioEl();
    act(() => {
      stateOf(el).duration = 180;
      el.dispatchEvent(new Event('loadedmetadata'));
      stateOf(el).time = 12.5;
      el.dispatchEvent(new Event('timeupdate'));
    });
    expect(state()).toMatchObject({ time: 12.5, duration: 180 });
  });

  // Safari's currentTime keeps advancing between reads during playback, where
  // Chrome holds it steady within a task. React reads a store snapshot more than
  // once per render; a value that differs every read made it re-render forever
  // (React error #185, iOS and macOS Safari only).
  it('survives a clock that advances on every read, as Safari\'s does', () => {
    render(<AudioProvider><Probe /></AudioProvider>);
    act(() => api.play(intro));
    const el = audioEl();
    vi.spyOn(HTMLMediaElement.prototype, 'currentTime', 'get').mockImplementation(function (this: HTMLMediaElement) {
      return (stateOf(this).time += 0.001);
    });
    expect(() => act(() => { el.dispatchEvent(new Event('timeupdate')); })).not.toThrow();
    expect(state().time).toBeGreaterThan(0);
  });

  it('plays the next track in the queue when one ends', () => {
    render(<AudioProvider><Probe /></AudioProvider>);
    act(() => api.play(intro, [intro, ballad]));
    act(() => {
      stateOf(audioEl()).paused = true;
      audioEl().dispatchEvent(new Event('ended'));
    });
    expect(state()).toMatchObject({ src: ballad.src, playing: true });
  });

  it('keeps playing when the page content changes (client-side navigation)', () => {
    const { rerender } = render(
      <AudioProvider>
        <Probe />
        <AudioPlayerComponent tracks={[{ id: '1', title: 'Intro', url: intro.src }]} />
      </AudioProvider>,
    );
    act(() => api.play(intro));
    const el = audioEl();
    rerender(
      <AudioProvider>
        <Probe />
        <p>Another page</p>
      </AudioProvider>,
    );
    expect(audioEl()).toBe(el);
    expect(state()).toMatchObject({ src: intro.src, playing: true });
    expect(document.querySelectorAll('audio')).toHaveLength(1);
  });

  it('drives the shared element from the page player and the bar', () => {
    render(
      <AudioProvider>
        <Probe />
        <AudioPlayerComponent tracks={[{ id: '1', title: 'Intro', url: intro.src }]} />
        <GlobalAudioPlayerBar />
      </AudioProvider>,
    );
    // Before anything plays, the page's first track is cued into the bar.
    expect(state()).toMatchObject({ src: intro.src, playing: false });
    fireEvent.click(screen.getByRole('button', { name: 'Play audio' }));
    expect(state().playing).toBe(true);
    fireEvent.click(screen.getByRole('button', { name: 'Pause audio' }));
    expect(state().playing).toBe(false);
  });

  it('releases the track a player cued, not just its first one, when it unmounts', () => {
    const tracks = [
      { id: '1', title: 'Intro', url: intro.src },
      { id: '2', title: 'Ballad', url: ballad.src },
    ];
    const { rerender } = render(
      <AudioProvider>
        <Probe />
        <AudioPlayerComponent tracks={tracks} />
      </AudioProvider>,
    );
    expect(state().src).toBe(intro.src);
    // Picking a track in the (non-compact) list cues it without playing.
    fireEvent.click(screen.getByRole('button', { name: /Ballad/ }));
    expect(state()).toMatchObject({ src: ballad.src, playing: false });
    rerender(
      <AudioProvider>
        <Probe />
      </AudioProvider>,
    );
    expect(state().src).toBeNull();
    expect(audioEl().hasAttribute('src')).toBe(false);
  });

  it('moves through the queue with next and previous, and stops at either end', () => {
    render(<AudioProvider><Probe /></AudioProvider>);
    act(() => api.play(intro, [intro, ballad]));
    act(() => api.previous());
    expect(state().src).toBe(intro.src);
    act(() => api.next());
    expect(state()).toMatchObject({ src: ballad.src, playing: true });
    act(() => api.next());
    expect(state().src).toBe(ballad.src);
    act(() => api.previous());
    expect(state().src).toBe(intro.src);
  });

  it('feeds the lock screen: metadata on load and media-key handlers through the queue', () => {
    const handlers = new Map<string, ((details: { seekTime?: number }) => void) | null>();
    const session = {
      metadata: null as unknown,
      playbackState: 'none',
      setActionHandler: (action: string, handler: ((details: { seekTime?: number }) => void) | null) => handlers.set(action, handler),
    };
    vi.stubGlobal('navigator', { ...navigator, mediaSession: session });
    vi.stubGlobal('MediaMetadata', class { constructor(init: object) { Object.assign(this, init); } });
    render(<AudioProvider><Probe /></AudioProvider>);
    act(() => api.play({ ...intro, imageUrl: 'https://example.com/cover.jpg' }, [intro, ballad]));
    expect(session.metadata).toMatchObject({ title: 'Intro', artist: 'True North' });
    expect(session.playbackState).toBe('playing');
    act(() => handlers.get('nexttrack')!({}));
    expect(state().src).toBe(ballad.src);
    act(() => handlers.get('seekto')!({ seekTime: 30 }));
    expect(audioEl().currentTime).toBe(30);
    act(() => handlers.get('pause')!({}));
    expect(session.playbackState).toBe('paused');
  });

  it('reports a play once per track (not on resume) and a completion when it ends', () => {
    trackClientEvent.mockClear();
    render(<AudioProvider><Probe /></AudioProvider>);
    act(() => api.play(intro, [intro, ballad]));
    act(() => api.pause());
    act(() => api.play());
    expect(trackClientEvent.mock.calls).toEqual([
      ['audio.played', { title: 'Intro', showTitle: 'True North', arrangementId: 1 }],
    ]);
    act(() => { audioEl().dispatchEvent(new Event('ended')); });
    expect(trackClientEvent.mock.calls.slice(1)).toEqual([
      ['audio.completed', { title: 'Intro', showTitle: 'True North', arrangementId: 1 }],
      ['audio.played', { title: 'Ballad', showTitle: 'True North', arrangementId: 2 }],
    ]);
  });

  it('throws a clear error outside the provider', () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    expect(() => render(<Probe />)).toThrow(/must be used within an AudioProvider/);
  });
});

describe('GlobalAudioPlayerBar cover art', () => {
  it('loads the cover through the image optimizer at thumbnail size, not the full original', () => {
    const original = 'https://yibokqolsyxosftcupgz.supabase.co/storage/v1/object/public/Bright%20Designs/files/shows/54/image/big.jpeg';
    render(
      <AudioProvider>
        <AudioPlayerComponent tracks={[{ id: '1', title: 'Misirlou', url: 'https://example.com/a.mp3', imageUrl: original }]} />
        <GlobalAudioPlayerBar />
      </AudioProvider>,
    );
    const img = screen.getByRole('img', { name: 'Misirlou' }) as HTMLImageElement;
    const src = img.getAttribute('src') ?? '';
    expect(src).not.toBe(original);
    expect(src).toContain('/_next/image');
    const width = Number(new URL(src, 'https://brightdesigns.band').searchParams.get('w'));
    expect(width).toBeGreaterThan(0);
    expect(width).toBeLessThanOrEqual(128);
  });
});

describe('GlobalAudioPlayerBar before playback', () => {
  const tracks = [
    { id: '1', title: 'Intro', url: intro.src },
    { id: '2', title: 'Ballad', url: ballad.src },
  ];
  it('stays hidden at every width while a track is only cued, and shows once playback starts', () => {
    render(
      <AudioProvider>
        <AudioPlayerComponent tracks={tracks} showTitle="True North" />
        <GlobalAudioPlayerBar />
      </AudioProvider>,
    );
    expect(screen.getByTestId('audio-bar').className).toMatch(/(^|\s)hidden(\s|$)/);
    expect(screen.getByTestId('audio-bar').className).not.toMatch(/sm:block/);
    fireEvent.click(screen.getByRole('button', { name: 'Play audio' }));
    expect(screen.getByTestId('audio-bar').className).not.toMatch(/(^|\s)hidden(\s|$)/);
  });

  it('has previous/next track buttons and no 10-second skip', () => {
    render(
      <AudioProvider>
        <Probe />
        <AudioPlayerComponent tracks={tracks} showTitle="True North" />
        <GlobalAudioPlayerBar />
      </AudioProvider>,
    );
    fireEvent.click(screen.getByRole('button', { name: 'Play audio' }));
    expect(screen.queryByRole('button', { name: /10 seconds/ })).toBeNull();
    const bar = screen.getByTestId('audio-bar');
    fireEvent.click(within(bar).getByRole('button', { name: 'Next track' }));
    expect(state().src).toBe(ballad.src);
    fireEvent.click(within(bar).getByRole('button', { name: 'Previous track' }));
    expect(state().src).toBe(intro.src);
  });
});

describe('GlobalAudioPlayerBar in admin', () => {
  it('hides and pauses on /admin, so the editors\' fixed Save row stays clickable (#93)', () => {
    // A fresh element each time, as a navigation would re-render the layout.
    const tree = () => (
      <AudioProvider>
        <Probe />
        <GlobalAudioPlayerBar />
      </AudioProvider>
    );
    const { rerender } = render(tree());
    act(() => api.play(intro));
    expect(screen.getByTestId('audio-bar')).toBeInTheDocument();
    expect(state().playing).toBe(true);

    route.pathname = '/admin/shows/21';
    rerender(tree());
    expect(screen.queryByTestId('audio-bar')).not.toBeInTheDocument();
    expect(state().playing).toBe(false);
    expect(document.body.style.paddingBottom).toBe('');

    // The track is still loaded: back on the public site the bar returns.
    route.pathname = '/shows/true-north';
    rerender(tree());
    expect(screen.getByTestId('audio-bar')).toBeInTheDocument();
  });
});
