import { useEffect } from 'react';
import type { Track } from '../types/music';
import type { PlayerSnapshot } from '../services/playerEngine';

interface MediaSessionCallbacks {
  onPlay: () => void;
  onPause: () => void;
  onPrevious: () => void;
  onNext: () => void;
  onSeekTo: (time: number) => void;
  onSeekBackward: (offset?: number) => void;
  onSeekForward: (offset?: number) => void;
}

/**
 * Integrates the browser Media Session API for Android/iOS lock-screen controls,
 * notification metadata, and hardware media buttons. Structured cleanly so a
 * Capacitor background audio plugin can attach to the same callbacks later.
 */
export function useMediaSession(
  currentTrack: Track | undefined,
  player: PlayerSnapshot,
  callbacks: MediaSessionCallbacks
): void {
  useEffect(() => {
    if (typeof navigator === 'undefined' || !('mediaSession' in navigator)) return;

    const ms = navigator.mediaSession;
    if (!currentTrack) {
      ms.metadata = null;
      ms.playbackState = 'none';
      return;
    }

    const artwork: MediaImage[] = [];
    if (currentTrack.coverUrl && !currentTrack.coverUrl.startsWith('data:image/svg')) {
      artwork.push({ src: currentTrack.coverUrl, sizes: '512x512', type: 'image/png' });
    } else {
      artwork.push(
        { src: './icons/icon-192.png', sizes: '192x192', type: 'image/png' },
        { src: './icons/icon-512.png', sizes: '512x512', type: 'image/png' }
      );
    }

    try {
      ms.metadata = new MediaMetadata({
        title: currentTrack.title,
        artist: currentTrack.artist,
        album: currentTrack.album || 'Spotifi',
        artwork,
      });
    } catch {
      // Some older WebViews throw on unsupported artwork types
    }
  }, [currentTrack]);

  useEffect(() => {
    if (typeof navigator === 'undefined' || !('mediaSession' in navigator)) return;
    navigator.mediaSession.playbackState = player.isPlaying ? 'playing' : 'paused';
  }, [player.isPlaying]);

  useEffect(() => {
    if (typeof navigator === 'undefined' || !('mediaSession' in navigator)) return;
    const ms = navigator.mediaSession;
    if (typeof ms.setPositionState === 'function' && player.duration > 0) {
      try {
        ms.setPositionState({
          duration: player.duration,
          playbackRate: player.playbackRate || 1,
          position: Math.min(Math.max(0, player.currentTime), player.duration),
        });
      } catch {
        // Ignore transient position mismatches during source transitions
      }
    }
  }, [player.currentTime, player.duration, player.playbackRate]);

  useEffect(() => {
    if (typeof navigator === 'undefined' || !('mediaSession' in navigator)) return;
    const ms = navigator.mediaSession;

    const handlers: [MediaSessionAction, MediaSessionActionHandler | null][] = [
      ['play', () => callbacks.onPlay()],
      ['pause', () => callbacks.onPause()],
      ['previoustrack', () => callbacks.onPrevious()],
      ['nexttrack', () => callbacks.onNext()],
      [
        'seekto',
        (details) => {
          if (typeof details.seekTime === 'number') {
            callbacks.onSeekTo(details.seekTime);
          }
        },
      ],
      [
        'seekbackward',
        (details) => {
          callbacks.onSeekBackward(details.seekOffset ?? 10);
        },
      ],
      [
        'seekforward',
        (details) => {
          callbacks.onSeekForward(details.seekOffset ?? 10);
        },
      ],
    ];

    for (const [action, handler] of handlers) {
      try {
        ms.setActionHandler(action, handler);
      } catch {
        // Unsupported action in this browser/WebView
      }
    }

    return () => {
      for (const [action] of handlers) {
        try {
          ms.setActionHandler(action, null);
        } catch {
          // Ignore cleanup errors
        }
      }
    };
  }, [callbacks]);
}
