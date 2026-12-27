// Persistent, visually hidden YouTube audio-only background music player for KrishnArcade.
// Plays YouTube track "PW9bcDZ4hr0" seamlessly starting/looping from 0:10 at 40% volume.
// Falls back cleanly to the built-in Web Audio API Raag Bhupali flute synth if blocked or offline.

import { useEffect, useRef } from 'react';
import { startAmbientMusic, stopAmbientMusic } from '../utils/sound';

const VIDEO_ID = 'PW9bcDZ4hr0';
const START_SECONDS = 10;
const TARGET_VOLUME = 40;
const LOAD_TIMEOUT_MS = 6500;

interface YTPlayer {
  playVideo: () => void;
  pauseVideo: () => void;
  mute: () => void;
  unMute: () => void;
  setVolume: (volume: number) => void;
  seekTo: (seconds: number, allowSeekAhead?: boolean) => void;
  destroy: () => void;
}

interface YTPlayerEvent {
  data: number;
  target: YTPlayer;
}

interface YTNamespace {
  Player: new (
    element: HTMLElement | string,
    options: {
      height: string | number;
      width: string | number;
      videoId: string;
      playerVars?: Record<string, string | number>;
      events?: {
        onReady?: (event: YTPlayerEvent) => void;
        onStateChange?: (event: YTPlayerEvent) => void;
        onError?: (event: YTPlayerEvent) => void;
      };
    }
  ) => YTPlayer;
  PlayerState: {
    ENDED: number;
    PLAYING: number;
    PAUSED: number;
    BUFFERING: number;
    CUED: number;
  };
}

declare global {
  interface Window {
    YT?: YTNamespace;
    onYouTubeIframeAPIReady?: () => void;
    __krishnarcadeYtCallbacks?: Array<() => void>;
    __krishnarcadeYtFailed?: boolean;
  }
}

function loadYouTubeIframeApi(onReady: () => void, onError: () => void): () => void {
  if (typeof window === 'undefined') return () => {};
  if (window.__krishnarcadeYtFailed) {
    onError();
    return () => {};
  }
  if (window.YT && typeof window.YT.Player === 'function') {
    onReady();
    return () => {};
  }

  let settled = false;
  const finishReady = () => {
    if (settled) return;
    settled = true;
    onReady();
  };
  const finishError = () => {
    if (settled) return;
    settled = true;
    onError();
  };

  if (!window.__krishnarcadeYtCallbacks) {
    window.__krishnarcadeYtCallbacks = [];
  }
  window.__krishnarcadeYtCallbacks.push(finishReady);

  const prevCallback = window.onYouTubeIframeAPIReady;
  window.onYouTubeIframeAPIReady = () => {
    if (typeof prevCallback === 'function') {
      try {
        prevCallback();
      } catch {
        // ignore unrelated listener errors
      }
    }
    const queue = window.__krishnarcadeYtCallbacks ?? [];
    window.__krishnarcadeYtCallbacks = [];
    queue.forEach((cb) => cb());
  };

  const existing = document.getElementById('yt-iframe-api-script') as HTMLScriptElement | null;
  if (!existing) {
    const script = document.createElement('script');
    script.id = 'yt-iframe-api-script';
    script.src = 'https://www.youtube.com/iframe_api';
    script.async = true;
    script.onerror = () => {
      window.__krishnarcadeYtFailed = true;
      finishError();
    };
    document.head.appendChild(script);
  } else {
    const handleErr = () => {
      window.__krishnarcadeYtFailed = true;
      finishError();
    };
    existing.addEventListener('error', handleErr, { once: true });
  }

  const timeoutId = window.setTimeout(() => {
    if (!window.YT || typeof window.YT.Player !== 'function') {
      finishError();
    }
  }, LOAD_TIMEOUT_MS);

  return () => {
    window.clearTimeout(timeoutId);
    if (window.__krishnarcadeYtCallbacks) {
      window.__krishnarcadeYtCallbacks = window.__krishnarcadeYtCallbacks.filter(
        (cb) => cb !== finishReady
      );
    }
  };
}

interface BackgroundMusicProps {
  /** True when the user has clicked the header toggle to enable music. Starts false to respect autoplay rules. */
  playing: boolean;
}

export function BackgroundMusic({ playing }: BackgroundMusicProps) {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const playerRef = useRef<YTPlayer | null>(null);
  const readyRef = useRef(false);
  const fallbackRef = useRef(false);
  const playingRef = useRef(playing);
  const startedOnceRef = useRef(false);

  // Sync desired play/pause state to either the YT player or the Web Audio synth fallback
  const syncPlayback = (wantPlay: boolean) => {
    if (fallbackRef.current) {
      if (wantPlay) startAmbientMusic();
      else stopAmbientMusic();
      return;
    }

    const player = playerRef.current;
    if (!player || !readyRef.current) return;

    try {
      if (wantPlay) {
        stopAmbientMusic();
        player.setVolume(TARGET_VOLUME);
        player.unMute();
        if (!startedOnceRef.current) {
          startedOnceRef.current = true;
          player.seekTo(START_SECONDS, true);
        }
        player.playVideo();
      } else {
        player.pauseVideo();
        player.mute();
      }
    } catch {
      fallbackRef.current = true;
      if (wantPlay) startAmbientMusic();
      else stopAmbientMusic();
    }
  };

  useEffect(() => {
    playingRef.current = playing;
    syncPlayback(playing);
  }, [playing]);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;

    let disposed = false;
    let readyTimeoutId: number | null = null;

    const activateFallback = () => {
      if (disposed || fallbackRef.current) return;
      fallbackRef.current = true;
      readyRef.current = false;
      if (readyTimeoutId !== null) {
        window.clearTimeout(readyTimeoutId);
        readyTimeoutId = null;
      }
      if (playerRef.current) {
        try {
          playerRef.current.destroy();
        } catch {
          // ignore cleanup errors
        }
        playerRef.current = null;
      }
      if (playingRef.current) {
        startAmbientMusic();
      }
    };

    const mountPlayer = () => {
      if (disposed || fallbackRef.current) return;
      if (!window.YT || typeof window.YT.Player !== 'function') {
        activateFallback();
        return;
      }

      // Dedicated child node so YT.Player replacing it never breaks React reconciliation
      host.innerHTML = '';
      const slot = document.createElement('div');
      host.appendChild(slot);

      try {
        readyTimeoutId = window.setTimeout(() => {
          if (!readyRef.current) activateFallback();
        }, LOAD_TIMEOUT_MS);

        const player = new window.YT.Player(slot, {
          height: 1,
          width: 1,
          videoId: VIDEO_ID,
          playerVars: {
            autoplay: 0,
            controls: 0,
            start: START_SECONDS,
            rel: 0,
            modestbranding: 1,
            disablekb: 1,
            fs: 0,
            iv_load_policy: 3,
            playsinline: 1,
            origin: window.location.origin,
          },
          events: {
            onReady: (e) => {
              if (disposed) {
                try {
                  e.target.destroy();
                } catch {
                  // ignore
                }
                return;
              }
              if (readyTimeoutId !== null) {
                window.clearTimeout(readyTimeoutId);
                readyTimeoutId = null;
              }
              playerRef.current = e.target;
              readyRef.current = true;
              try {
                e.target.setVolume(TARGET_VOLUME);
                e.target.mute();
                e.target.seekTo(START_SECONDS, true);
              } catch {
                activateFallback();
                return;
              }
              if (playingRef.current) {
                syncPlayback(true);
              }
            },
            onStateChange: (e) => {
              if (disposed || fallbackRef.current) return;
              const endedCode = window.YT?.PlayerState?.ENDED ?? 0;
              if (e.data === endedCode) {
                try {
                  e.target.seekTo(START_SECONDS, true);
                  if (playingRef.current) {
                    e.target.playVideo();
                  }
                } catch {
                  activateFallback();
                }
              }
            },
            onError: () => {
              activateFallback();
            },
          },
        });

        playerRef.current = player;
      } catch {
        activateFallback();
      }
    };

    const cancelApiLoad = loadYouTubeIframeApi(mountPlayer, activateFallback);

    return () => {
      disposed = true;
      cancelApiLoad();
      if (readyTimeoutId !== null) window.clearTimeout(readyTimeoutId);
      readyRef.current = false;
      stopAmbientMusic();
      if (playerRef.current) {
        try {
          playerRef.current.destroy();
        } catch {
          // ignore
        }
        playerRef.current = null;
      }
      if (host) host.innerHTML = '';
    };
  }, []);

  // Completely hidden off-screen 1x1 audio-only container
  return (
    <div
      ref={hostRef}
      aria-hidden="true"
      className="fixed -left-[9999px] -top-[9999px] w-[1px] h-[1px] overflow-hidden opacity-0 pointer-events-none"
    />
  );
}
