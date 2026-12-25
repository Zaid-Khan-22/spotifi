import type { PlayerState, Track } from '../types/music';
import { createNextCycleShuffle, createShuffleOrder } from '../utils/shuffle';
import { DEFAULT_PLAYER_STATE, storageService } from './storageService';

export interface PlayerSnapshot extends PlayerState {
  duration: number;
  buffered: number;
  isLoading: boolean;
  error: string | null;
  playbackRate: number;
}

type Listener = (snapshot: PlayerSnapshot) => void;
type TrackPlayedCallback = (trackId: string) => void;

/**
 * Pure decoupled HTML5 audio playback engine with true Fisher-Yates shuffle,
 * repeat modes, queue manipulation, state persistence, and MediaSession-friendly events.
 */
class PlayerEngine {
  private audio: HTMLAudioElement;
  private listeners = new Set<Listener>();
  private trackResolver: (trackId: string) => Track | undefined = () => undefined;
  private onTrackPlayed: TrackPlayedCallback | null = null;
  private saveTimer: number | null = null;
  private loadedTrackId: string | null = null;
  private pendingSeekTime: number | null = null;
  private isRestoring = false;

  private state: PlayerSnapshot = {
    ...DEFAULT_PLAYER_STATE,
    duration: 0,
    buffered: 0,
    isLoading: false,
    error: null,
    playbackRate: 1,
  };

  constructor() {
    this.audio = new Audio();
    this.audio.preload = 'metadata';
    this.audio.volume = this.state.volume;
    this.audio.muted = this.state.isMuted;
    this.bindAudioEvents();
  }

  setTrackResolver(resolver: (trackId: string) => Track | undefined): void {
    this.trackResolver = resolver;
  }

  setOnTrackPlayed(cb: TrackPlayedCallback): void {
    this.onTrackPlayed = cb;
  }

  getSnapshot(): PlayerSnapshot {
    return { ...this.state };
  }

  getAudioElement(): HTMLAudioElement {
    return this.audio;
  }

  subscribe(listener: Listener): () => void {
    this.listeners.add(listener);
    listener(this.getSnapshot());
    return () => {
      this.listeners.delete(listener);
    };
  }

  private emit(): void {
    const snap = this.getSnapshot();
    for (const listener of this.listeners) {
      listener(snap);
    }
  }

  private patch(partial: Partial<PlayerSnapshot>, persist = false): void {
    this.state = { ...this.state, ...partial };
    this.emit();
    if (persist) this.schedulePersist();
  }

  private schedulePersist(): void {
    if (this.saveTimer !== null) return;
    this.saveTimer = window.setTimeout(() => {
      this.saveTimer = null;
      void storageService.savePlayerState({
        currentTrackId: this.state.currentTrackId,
        queue: this.state.queue,
        shuffleOrder: this.state.shuffleOrder,
        queueIndex: this.state.queueIndex,
        history: this.state.history.slice(0, 50),
        isPlaying: false,
        isShuffle: this.state.isShuffle,
        repeatMode: this.state.repeatMode,
        volume: this.state.volume,
        isMuted: this.state.isMuted,
        currentTime: this.state.currentTime,
      });
    }, 600);
  }

  private bindAudioEvents(): void {
    this.audio.addEventListener('timeupdate', () => {
      if (this.isRestoring) return;
      const currentTime = this.audio.currentTime || 0;
      let buffered = this.state.buffered;
      if (this.audio.buffered.length > 0) {
        buffered = this.audio.buffered.end(this.audio.buffered.length - 1);
      }
      this.patch({ currentTime, buffered }, Math.floor(currentTime) % 5 === 0);
    });

    this.audio.addEventListener('loadedmetadata', () => {
      const duration = Number.isFinite(this.audio.duration) ? this.audio.duration : 0;
      this.isRestoring = false;
      if (this.pendingSeekTime !== null && duration > 0) {
        const clamped = Math.min(Math.max(0, this.pendingSeekTime), Math.max(0, duration - 0.5));
        try {
          this.audio.currentTime = clamped;
        } catch {
          // Ignore seek errors before ready
        }
        this.pendingSeekTime = null;
        this.patch({ duration, currentTime: clamped, isLoading: false });
      } else {
        this.patch({ duration, isLoading: false });
      }
    });

    this.audio.addEventListener('waiting', () => {
      this.patch({ isLoading: true });
    });

    this.audio.addEventListener('playing', () => {
      this.patch({ isPlaying: true, isLoading: false, error: null });
    });

    this.audio.addEventListener('pause', () => {
      this.patch({ isPlaying: false, isLoading: false }, true);
    });

    this.audio.addEventListener('canplay', () => {
      this.patch({ isLoading: false });
    });

    this.audio.addEventListener('ended', () => {
      void this.handleTrackEnded();
    });

    this.audio.addEventListener('error', () => {
      if (!this.state.currentTrackId) return;
      const track = this.trackResolver(this.state.currentTrackId);
      const message =
        track?.sourceType === 'audius'
          ? 'Could not stream track. Check your internet connection.'
          : 'Unable to play this audio file.';
      this.patch({ isPlaying: false, isLoading: false, error: message });
    });

    // Flush playback state immediately when Android backgrounds or closes the app
    const flushNow = () => {
      if (this.saveTimer !== null) {
        window.clearTimeout(this.saveTimer);
        this.saveTimer = null;
      }
      void storageService.savePlayerState({
        currentTrackId: this.state.currentTrackId,
        queue: this.state.queue,
        shuffleOrder: this.state.shuffleOrder,
        queueIndex: this.state.queueIndex,
        history: this.state.history.slice(0, 50),
        isPlaying: false,
        isShuffle: this.state.isShuffle,
        repeatMode: this.state.repeatMode,
        volume: this.state.volume,
        isMuted: this.state.isMuted,
        currentTime: this.state.currentTime,
      });
    };
    window.addEventListener('pagehide', flushNow);
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'hidden') flushNow();
    });
  }

  private getActiveOrder(): string[] {
    if (this.state.isShuffle && this.state.shuffleOrder.length > 0) {
      return this.state.shuffleOrder;
    }
    return this.state.queue;
  }

  async restore(saved: PlayerState, autoResume: boolean, playbackRate = 1): Promise<void> {
    this.audio.volume = saved.volume;
    this.audio.muted = saved.isMuted;
    this.audio.playbackRate = playbackRate;

    if (!autoResume || !saved.currentTrackId) {
      this.patch({
        ...saved,
        currentTrackId: null,
        currentTime: 0,
        isPlaying: false,
        playbackRate,
      });
      return;
    }

    const track = this.trackResolver(saved.currentTrackId);
    if (!track) {
      this.patch({
        ...saved,
        currentTrackId: null,
        currentTime: 0,
        isPlaying: false,
        playbackRate,
      });
      return;
    }

    this.isRestoring = true;
    this.pendingSeekTime = saved.currentTime || 0;
    this.patch({
      ...saved,
      isPlaying: false,
      duration: track.duration || 0,
      error: null,
      playbackRate,
    });
    await this.loadSource(track, false);
  }

  private async loadSource(track: Track, autoPlay: boolean): Promise<void> {
    this.patch({ isLoading: true, error: null });

    let srcUrl: string | null = track.src;
    if (track.sourceType === 'local') {
      srcUrl = await storageService.getAudioUrl(track.src);
      if (!srcUrl) {
        this.patch({
          isPlaying: false,
          isLoading: false,
          error: 'Local audio file is missing from device storage.',
        });
        return;
      }
    }

    if (this.loadedTrackId !== track.id || this.audio.src !== srcUrl) {
      this.audio.src = srcUrl;
      this.audio.load();
      this.audio.playbackRate = this.state.playbackRate;
      this.loadedTrackId = track.id;
    }

    if (autoPlay) {
      try {
        await this.audio.play();
        this.patch({ isPlaying: true, isLoading: false, error: null }, true);
      } catch (err) {
        const message =
          err instanceof Error && err.name === 'NotAllowedError'
            ? 'Tap Play to start audio playback.'
            : track.sourceType === 'audius'
            ? 'Stream unavailable. You may be offline.'
            : 'Playback failed for this track.';
        this.patch({ isPlaying: false, isLoading: false, error: message });
      }
    } else {
      this.patch({ isLoading: false });
    }
  }

  private recordHistory(trackId: string): string[] {
    const next = [trackId, ...this.state.history.filter((id) => id !== trackId)].slice(0, 50);
    this.onTrackPlayed?.(trackId);
    return next;
  }

  async playTrack(trackId: string, contextQueue?: string[]): Promise<void> {
    const track = this.trackResolver(trackId);
    if (!track) return;

    let queue = contextQueue ? contextQueue.slice() : this.state.queue.slice();
    if (!queue.includes(trackId)) {
      if (contextQueue) {
        queue = [trackId, ...queue];
      } else {
        queue = [...queue, trackId];
      }
    }

    let shuffleOrder = this.state.shuffleOrder;
    let queueIndex = 0;

    if (this.state.isShuffle) {
      if (contextQueue || !shuffleOrder.includes(trackId)) {
        shuffleOrder = createShuffleOrder(queue, trackId);
        queueIndex = 0;
      } else {
        queueIndex = shuffleOrder.indexOf(trackId);
      }
    } else {
      shuffleOrder = [];
      queueIndex = queue.indexOf(trackId);
    }

    const history = this.recordHistory(trackId);
    this.pendingSeekTime = null;
    this.isRestoring = false;

    this.patch(
      {
        currentTrackId: trackId,
        queue,
        shuffleOrder,
        queueIndex,
        history,
        currentTime: 0,
        duration: track.duration || 0,
        error: null,
      },
      true
    );

    if (this.loadedTrackId === trackId) {
      try {
        this.audio.currentTime = 0;
        await this.audio.play();
        this.patch({ isPlaying: true }, true);
      } catch {
        await this.loadSource(track, true);
      }
    } else {
      await this.loadSource(track, true);
    }
  }

  async togglePlay(): Promise<void> {
    if (!this.state.currentTrackId) {
      const order = this.getActiveOrder();
      if (order.length > 0) {
        await this.playTrack(order[0]);
      }
      return;
    }

    if (this.audio.paused) {
      const track = this.trackResolver(this.state.currentTrackId);
      if (!track) return;
      if (this.loadedTrackId !== track.id || !this.audio.src) {
        await this.loadSource(track, true);
        return;
      }
      try {
        await this.audio.play();
        this.patch({ isPlaying: true, error: null }, true);
      } catch {
        await this.loadSource(track, true);
      }
    } else {
      this.audio.pause();
      this.patch({ isPlaying: false }, true);
    }
  }

  pause(): void {
    this.audio.pause();
    this.patch({ isPlaying: false }, true);
  }

  seek(seconds: number): void {
    const duration = this.state.duration || this.audio.duration || 0;
    const clamped = Math.max(0, duration > 0 ? Math.min(seconds, duration) : seconds);
    try {
      this.audio.currentTime = clamped;
    } catch {
      this.pendingSeekTime = clamped;
    }
    this.patch({ currentTime: clamped }, true);
  }

  setVolume(volume: number): void {
    const clamped = Math.max(0, Math.min(1, volume));
    this.audio.volume = clamped;
    const isMuted = clamped === 0 ? true : false;
    this.audio.muted = isMuted;
    this.patch({ volume: clamped, isMuted }, true);
  }

  toggleMute(): void {
    const isMuted = !this.state.isMuted;
    this.audio.muted = isMuted;
    if (!isMuted && this.state.volume === 0) {
      this.audio.volume = 0.5;
      this.patch({ isMuted, volume: 0.5 }, true);
      return;
    }
    this.patch({ isMuted }, true);
  }

  setPlaybackRate(rate: number): void {
    const clamped = Math.max(0.5, Math.min(2, rate));
    this.audio.playbackRate = clamped;
    this.patch({ playbackRate: clamped });
  }

  toggleShuffle(): void {
    const nextShuffle = !this.state.isShuffle;
    if (nextShuffle) {
      // Keep current track pinned at index 0 so playback never interrupts
      const shuffleOrder = createShuffleOrder(this.state.queue, this.state.currentTrackId);
      const queueIndex = this.state.currentTrackId
        ? Math.max(0, shuffleOrder.indexOf(this.state.currentTrackId))
        : 0;
      this.patch({ isShuffle: true, shuffleOrder, queueIndex }, true);
    } else {
      // Restore original queue order positioned at the current track
      const queueIndex = this.state.currentTrackId
        ? this.state.queue.indexOf(this.state.currentTrackId)
        : -1;
      this.patch({ isShuffle: false, shuffleOrder: [], queueIndex }, true);
    }
  }

  setRepeatMode(mode: PlayerState['repeatMode']): void {
    this.patch({ repeatMode: mode }, true);
  }

  cycleRepeatMode(): void {
    const modes: PlayerState['repeatMode'][] = ['off', 'all', 'one'];
    const next = modes[(modes.indexOf(this.state.repeatMode) + 1) % modes.length];
    this.patch({ repeatMode: next }, true);
  }

  private async handleTrackEnded(): Promise<void> {
    if (this.state.repeatMode === 'one' && this.state.currentTrackId) {
      this.audio.currentTime = 0;
      try {
        await this.audio.play();
      } catch {
        this.patch({ isPlaying: false });
      }
      return;
    }
    await this.next(true);
  }

  async next(fromEnded = false): Promise<void> {
    const order = this.getActiveOrder();
    if (order.length === 0) return;

    const currentIdx = this.state.currentTrackId ? order.indexOf(this.state.currentTrackId) : -1;
    let nextIdx = currentIdx + 1;

    if (nextIdx >= order.length) {
      if (this.state.repeatMode === 'all' || (!fromEnded && order.length > 0)) {
        if (this.state.isShuffle) {
          const fresh = createNextCycleShuffle(this.state.queue, this.state.currentTrackId);
          const nextId = fresh[0];
          const track = this.trackResolver(nextId);
          if (!track) return;
          const history = this.recordHistory(nextId);
          this.patch(
            {
              shuffleOrder: fresh,
              queueIndex: 0,
              currentTrackId: nextId,
              currentTime: 0,
              duration: track.duration || 0,
              history,
            },
            true
          );
          await this.loadSource(track, true);
          return;
        }
        nextIdx = 0;
      } else {
        this.patch({ isPlaying: false, currentTime: this.state.duration }, true);
        return;
      }
    }

    const nextId = order[nextIdx];
    await this.jumpToQueueIndex(nextIdx, nextId);
  }

  async previous(): Promise<void> {
    if (this.audio.currentTime > 3) {
      this.seek(0);
      return;
    }
    const order = this.getActiveOrder();
    if (order.length === 0) return;

    const currentIdx = this.state.currentTrackId ? order.indexOf(this.state.currentTrackId) : 0;
    let prevIdx = currentIdx - 1;
    if (prevIdx < 0) {
      prevIdx = this.state.repeatMode === 'all' ? order.length - 1 : 0;
    }
    await this.jumpToQueueIndex(prevIdx, order[prevIdx]);
  }

  async jumpToQueueIndex(index: number, expectedTrackId?: string): Promise<void> {
    const order = this.getActiveOrder();
    if (index < 0 || index >= order.length) return;
    const trackId = expectedTrackId ?? order[index];
    const track = this.trackResolver(trackId);
    if (!track) return;

    const history = this.recordHistory(trackId);
    this.pendingSeekTime = null;
    this.patch(
      {
        currentTrackId: trackId,
        queueIndex: index,
        currentTime: 0,
        duration: track.duration || 0,
        history,
        error: null,
      },
      true
    );
    await this.loadSource(track, true);
  }

  playNext(trackId: string): void {
    const order = this.getActiveOrder().slice();
    const queue = this.state.queue.slice();

    if (!this.state.currentTrackId) {
      void this.playTrack(trackId, [trackId]);
      return;
    }

    // Remove existing occurrence if it's not currently playing
    if (trackId !== this.state.currentTrackId) {
      const existingOrderIdx = order.indexOf(trackId);
      if (existingOrderIdx !== -1) order.splice(existingOrderIdx, 1);

      const curIdx = order.indexOf(this.state.currentTrackId);
      order.splice(curIdx + 1, 0, trackId);

      if (!queue.includes(trackId)) {
        const qCurIdx = queue.indexOf(this.state.currentTrackId);
        queue.splice(qCurIdx + 1, 0, trackId);
      }
    }

    if (this.state.isShuffle) {
      const queueIndex = order.indexOf(this.state.currentTrackId);
      this.patch({ queue, shuffleOrder: order, queueIndex }, true);
    } else {
      const queueIndex = order.indexOf(this.state.currentTrackId);
      this.patch({ queue: order, queueIndex }, true);
    }
  }

  addToQueue(trackId: string): void {
    if (!this.state.currentTrackId) {
      void this.playTrack(trackId, [trackId]);
      return;
    }
    const queue = this.state.queue.includes(trackId)
      ? this.state.queue
      : [...this.state.queue, trackId];
    const shuffleOrder =
      this.state.isShuffle && !this.state.shuffleOrder.includes(trackId)
        ? [...this.state.shuffleOrder, trackId]
        : this.state.shuffleOrder;
    this.patch({ queue, shuffleOrder }, true);
  }

  removeFromQueue(index: number): void {
    const isShuffled = this.state.isShuffle && this.state.shuffleOrder.length > 0;
    const order = (isShuffled ? this.state.shuffleOrder : this.state.queue).slice();
    if (index < 0 || index >= order.length) return;
    const [removedId] = order.splice(index, 1);

    const queue = this.state.queue.filter((id) => id !== removedId || order.includes(id));
    const currentIdx = this.state.currentTrackId ? order.indexOf(this.state.currentTrackId) : -1;

    if (isShuffled) {
      this.patch({ queue, shuffleOrder: order, queueIndex: currentIdx }, true);
    } else {
      this.patch({ queue: order, queueIndex: currentIdx }, true);
    }
  }

  reorderQueue(fromIndex: number, toIndex: number): void {
    if (fromIndex === toIndex) return;
    const isShuffled = this.state.isShuffle && this.state.shuffleOrder.length > 0;
    const order = (isShuffled ? this.state.shuffleOrder : this.state.queue).slice();
    if (
      fromIndex < 0 ||
      fromIndex >= order.length ||
      toIndex < 0 ||
      toIndex >= order.length
    ) {
      return;
    }
    const [moved] = order.splice(fromIndex, 1);
    order.splice(toIndex, 0, moved);
    const queueIndex = this.state.currentTrackId ? order.indexOf(this.state.currentTrackId) : -1;

    if (isShuffled) {
      this.patch({ shuffleOrder: order, queueIndex }, true);
    } else {
      this.patch({ queue: order, queueIndex }, true);
    }
  }

  clearUpcoming(): void {
    if (!this.state.currentTrackId) {
      this.patch({ queue: [], shuffleOrder: [], queueIndex: -1 }, true);
      return;
    }
    const cur = this.state.currentTrackId;
    this.patch(
      {
        queue: [cur],
        shuffleOrder: this.state.isShuffle ? [cur] : [],
        queueIndex: 0,
      },
      true
    );
  }

  handleTrackDeleted(trackId: string): void {
    const queue = this.state.queue.filter((id) => id !== trackId);
    const shuffleOrder = this.state.shuffleOrder.filter((id) => id !== trackId);
    const history = this.state.history.filter((id) => id !== trackId);

    if (this.state.currentTrackId === trackId) {
      this.audio.pause();
      this.audio.src = '';
      this.loadedTrackId = null;
      this.patch(
        {
          currentTrackId: null,
          queue,
          shuffleOrder,
          queueIndex: -1,
          history,
          isPlaying: false,
          currentTime: 0,
          duration: 0,
        },
        true
      );
      return;
    }

    const active = this.state.isShuffle ? shuffleOrder : queue;
    const queueIndex = this.state.currentTrackId ? active.indexOf(this.state.currentTrackId) : -1;
    this.patch({ queue, shuffleOrder, queueIndex, history }, true);
  }
}

export const playerEngine = new PlayerEngine();
