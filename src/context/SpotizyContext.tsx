import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import type {
  AppRoute,
  HistoryEntry,
  LibraryBackup,
  Playlist,
  StorageStats,
  Track,
  UserSettings,
} from '../types/music';
import { playerEngine, type PlayerSnapshot } from '../services/playerEngine';
import { DEFAULT_USER_SETTINGS, storageService } from '../services/storageService';
import { useMediaSession } from '../hooks/useMediaSession';

export interface ToastMessage {
  id: string;
  text: string;
  tone?: 'default' | 'success' | 'warning' | 'error';
}

export interface ImportProgress {
  current: number;
  total: number;
  fileName: string;
}

interface SpotizyContextValue {
  // Init
  isReady: boolean;

  // Navigation
  route: AppRoute;
  navigate: (route: AppRoute) => void;

  // Catalog & Library
  tracks: Track[];
  trackMap: Map<string, Track>;
  playlists: Playlist[];
  likedTrackIds: string[];
  history: HistoryEntry[];
  settings: UserSettings;
  storageStats: StorageStats;

  // Player
  player: PlayerSnapshot;
  currentTrack: Track | undefined;
  activeQueueTracks: Track[];
  playTrack: (track: Track, contextTracks?: Track[]) => Promise<void>;
  playTracksList: (tracks: Track[], startIndex?: number, shuffle?: boolean) => Promise<void>;
  togglePlay: () => Promise<void>;
  seek: (seconds: number) => void;
  seekBy: (deltaSeconds: number) => void;
  next: () => Promise<void>;
  previous: () => Promise<void>;
  setVolume: (volume: number) => void;
  toggleMute: () => void;
  toggleShuffle: () => void;
  setRepeatMode: (mode: 'off' | 'all' | 'one') => void;
  cycleRepeatMode: () => void;
  toggleLoopTrack: (track: Track, contextTracks?: Track[]) => Promise<void>;
  loopPlaylist: (tracks: Track[]) => Promise<void>;
  setPlaybackRate: (rate: number) => void;
  playNextInQueue: (track: Track) => void;
  addToQueue: (track: Track) => void;
  removeFromQueue: (index: number) => void;
  reorderQueue: (fromIndex: number, toIndex: number) => void;
  jumpToQueueIndex: (index: number) => Promise<void>;
  clearUpcomingQueue: () => void;

  // Library actions
  toggleLike: (track: Track) => void;
  isLiked: (trackId: string) => boolean;
  createPlaylist: (name: string, description?: string) => Promise<Playlist>;
  updatePlaylist: (id: string, updates: Partial<Pick<Playlist, 'name' | 'description' | 'coverUrl'>>) => Promise<void>;
  deletePlaylist: (id: string) => Promise<void>;
  reorderPlaylists: (fromIndex: number, toIndex: number) => Promise<void>;
  addTrackToPlaylist: (playlistId: string, track: Track) => Promise<void>;
  removeTrackFromPlaylist: (playlistId: string, trackId: string) => Promise<void>;
  moveTrackInPlaylist: (playlistId: string, fromIndex: number, toIndex: number) => Promise<void>;
  importFiles: (files: FileList | File[]) => Promise<void>;
  openFilePicker: () => void;
  deleteLocalTrack: (trackId: string) => Promise<void>;
  clearAllLocalTracks: () => Promise<void>;
  clearHistory: () => Promise<void>;
  updateSettings: (partial: Partial<UserSettings>) => Promise<void>;
  exportBackup: () => Promise<void>;
  importBackupFile: (file: File) => Promise<void>;
  refreshStorageStats: () => Promise<void>;

  // Modals & UI chrome
  isFullPlayerOpen: boolean;
  setFullPlayerOpen: (open: boolean) => void;
  isQueueDrawerOpen: boolean;
  setQueueDrawerOpen: (open: boolean) => void;
  createPlaylistModalOpen: boolean;
  setCreatePlaylistModalOpen: (open: boolean) => void;
  playlistPickerTrack: Track | null;
  setPlaylistPickerTrack: (track: Track | null) => void;
  editingPlaylist: Playlist | null;
  setEditingPlaylist: (playlist: Playlist | null) => void;
  importProgress: ImportProgress | null;
  toasts: ToastMessage[];
  showToast: (text: string, tone?: ToastMessage['tone']) => void;
  dismissToast: (id: string) => void;
  registerRemoteTracks: (incoming: Track[]) => void;
}

const SpotizyContext = createContext<SpotizyContextValue | null>(null);

export const SpotizyProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [isReady, setIsReady] = useState(false);
  const [route, setRoute] = useState<AppRoute>({ page: 'home' });

  const [starterTracks, setStarterTracks] = useState<Track[]>([]);
  const [storedTracks, setStoredTracks] = useState<Track[]>([]);
  const [ephemeralTracks, setEphemeralTracks] = useState<Record<string, Track>>({});
  const [playlists, setPlaylists] = useState<Playlist[]>([]);
  const [likedTrackIds, setLikedTrackIds] = useState<string[]>([]);
  const [history, setHistory] = useState<HistoryEntry[]>([]);
  const [settings, setSettings] = useState<UserSettings>(DEFAULT_USER_SETTINGS);
  const [storageStats, setStorageStats] = useState<StorageStats>({
    localTrackCount: 0,
    audioBytes: 0,
    coverBytes: 0,
    totalBytes: 0,
  });

  const [player, setPlayer] = useState<PlayerSnapshot>(() => playerEngine.getSnapshot());
  const [isFullPlayerOpen, setFullPlayerOpen] = useState(false);
  const [isQueueDrawerOpen, setQueueDrawerOpen] = useState(false);
  const [createPlaylistModalOpen, setCreatePlaylistModalOpen] = useState(false);
  const [playlistPickerTrack, setPlaylistPickerTrack] = useState<Track | null>(null);
  const [editingPlaylist, setEditingPlaylist] = useState<Playlist | null>(null);
  const [importProgress, setImportProgress] = useState<ImportProgress | null>(null);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const trackMapRef = useRef<Map<string, Track>>(new Map());
  const playlistsRef = useRef<Playlist[]>([]);
  const likedTrackIdsRef = useRef<string[]>([]);

  useEffect(() => {
    playlistsRef.current = playlists;
  }, [playlists]);

  useEffect(() => {
    likedTrackIdsRef.current = likedTrackIds;
  }, [likedTrackIds]);

  const showToast = useCallback((text: string, tone: ToastMessage['tone'] = 'default') => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    setToasts((prev) => [...prev.slice(-3), { id, text, tone }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3400);
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  // Unified track list (local first, then starter, then persisted remote tracks)
  const tracks = useMemo(() => {
    const map = new Map<string, Track>();
    for (const t of starterTracks) map.set(t.id, t);
    for (const t of storedTracks) map.set(t.id, t);
    return Array.from(map.values()).sort((a, b) => {
      if (a.sourceType === 'local' && b.sourceType !== 'local') return -1;
      if (b.sourceType === 'local' && a.sourceType !== 'local') return 1;
      return b.addedAt - a.addedAt;
    });
  }, [starterTracks, storedTracks]);

  // Complete lookup map including ephemeral Audius discover tracks currently in queue
  const trackMap = useMemo(() => {
    const map = new Map<string, Track>();
    for (const t of starterTracks) map.set(t.id, t);
    for (const t of Object.values(ephemeralTracks)) map.set(t.id, t);
    for (const t of storedTracks) map.set(t.id, t);
    return map;
  }, [starterTracks, storedTracks, ephemeralTracks]);

  useEffect(() => {
    trackMapRef.current = trackMap;
  }, [trackMap]);

  const registerRemoteTracks = useCallback((incoming: Track[]) => {
    if (incoming.length === 0) return;
    setEphemeralTracks((prev) => {
      const next = { ...prev };
      for (const t of incoming) next[t.id] = t;
      return next;
    });
  }, []);

  const ensureRemoteTrackPersisted = useCallback(
    async (track: Track) => {
      if (track.sourceType === 'audius' && !storedTracks.some((t) => t.id === track.id)) {
        await storageService.saveRemoteTrack(track);
        setStoredTracks((prev) => (prev.some((t) => t.id === track.id) ? prev : [track, ...prev]));
      }
    },
    [storedTracks]
  );

  const refreshStorageStats = useCallback(async () => {
    const stats = await storageService.getStorageStats();
    setStorageStats(stats);
  }, []);

  // Hydrate app on startup
  useEffect(() => {
    let active = true;

    const unsubscribe = playerEngine.subscribe((snap) => {
      setPlayer(snap);
    });

    playerEngine.setTrackResolver((id) => trackMapRef.current.get(id));
    playerEngine.setOnTrackPlayed((trackId) => {
      setHistory((prev) => {
        const next = [{ trackId, playedAt: Date.now() }, ...prev.filter((h) => h.trackId !== trackId)].slice(
          0,
          100
        );
        void storageService.saveHistory(next);
        return next;
      });
    });

    (async () => {
      const [starter, stored, pls, likes, hist, userSettings, savedPlayer, stats] =
        await Promise.all([
          storageService.loadStarterCatalog(),
          storageService.getAllStoredTracks(),
          storageService.getPlaylists(),
          storageService.getLikedTrackIds(),
          storageService.getHistory(),
          storageService.getSettings(),
          storageService.getPlayerState(),
          storageService.getStorageStats(),
        ]);

      if (!active) return;

      const bootMap = new Map<string, Track>();
      for (const t of starter) bootMap.set(t.id, t);
      for (const t of stored) bootMap.set(t.id, t);
      trackMapRef.current = bootMap;

      setStarterTracks(starter);
      setStoredTracks(stored);
      playlistsRef.current = pls;
      setPlaylists(pls);
      likedTrackIdsRef.current = likes;
      setLikedTrackIds(likes);
      setHistory(hist);
      setSettings(userSettings);
      setStorageStats(stats);

      await playerEngine.restore(savedPlayer, userSettings.autoResume, userSettings.playbackRate);
      setIsReady(true);
    })();

    return () => {
      active = false;
      unsubscribe();
    };
  }, []);

  // Cleanup object URLs only on unmount
  useEffect(() => {
    return () => {
      storageService.revokeAllUrls();
    };
  }, []);

  // Player helpers
  const currentTrack = player.currentTrackId ? trackMap.get(player.currentTrackId) : undefined;

  const activeQueueTracks = useMemo(() => {
    const ids =
      player.isShuffle && player.shuffleOrder.length > 0 ? player.shuffleOrder : player.queue;
    return ids.map((id) => trackMap.get(id)).filter((t): t is Track => Boolean(t));
  }, [player.isShuffle, player.shuffleOrder, player.queue, trackMap]);

  const playTrack = useCallback(
    async (track: Track, contextTracks?: Track[]) => {
      registerRemoteTracks(contextTracks ? [track, ...contextTracks] : [track]);
      // Ensure immediate resolver visibility before playerEngine loads
      trackMapRef.current.set(track.id, track);
      if (contextTracks) {
        for (const t of contextTracks) trackMapRef.current.set(t.id, t);
      }
      if (track.sourceType === 'audius') {
        void ensureRemoteTrackPersisted(track);
      }
      const contextIds = contextTracks?.map((t) => t.id);
      await playerEngine.playTrack(track.id, contextIds);
    },
    [registerRemoteTracks, ensureRemoteTrackPersisted]
  );

  const playTracksList = useCallback(
    async (list: Track[], startIndex = 0, shuffle = false) => {
      if (list.length === 0) return;
      registerRemoteTracks(list);
      for (const t of list) trackMapRef.current.set(t.id, t);

      if (shuffle && !playerEngine.getSnapshot().isShuffle) {
        playerEngine.toggleShuffle();
      }

      const idx = shuffle
        ? Math.floor(Math.random() * list.length)
        : Math.max(0, Math.min(startIndex, list.length - 1));
      const target = list[idx];
      if (target.sourceType === 'audius') void ensureRemoteTrackPersisted(target);
      await playerEngine.playTrack(
        target.id,
        list.map((t) => t.id)
      );
    },
    [registerRemoteTracks, ensureRemoteTrackPersisted]
  );

  const togglePlay = useCallback(() => playerEngine.togglePlay(), []);
  const seek = useCallback((s: number) => playerEngine.seek(s), []);
  const seekBy = useCallback((deltaSeconds: number) => {
    const snap = playerEngine.getSnapshot();
    const target = Math.max(
      0,
      snap.duration > 0
        ? Math.min(snap.duration, snap.currentTime + deltaSeconds)
        : snap.currentTime + deltaSeconds
    );
    playerEngine.seek(target);
  }, []);
  const next = useCallback(() => playerEngine.next(false), []);
  const previous = useCallback(() => playerEngine.previous(), []);
  const setVolume = useCallback((v: number) => playerEngine.setVolume(v), []);
  const toggleMute = useCallback(() => playerEngine.toggleMute(), []);
  const toggleShuffle = useCallback(() => playerEngine.toggleShuffle(), []);
  const setRepeatMode = useCallback((mode: 'off' | 'all' | 'one') => {
    playerEngine.setRepeatMode(mode);
  }, []);
  const cycleRepeatMode = useCallback(() => playerEngine.cycleRepeatMode(), []);
  const toggleLoopTrack = useCallback(
    async (track: Track, contextTracks?: Track[]) => {
      const snap = playerEngine.getSnapshot();
      if (snap.currentTrackId === track.id && snap.repeatMode === 'one') {
        playerEngine.setRepeatMode('off');
        showToast('Song loop off');
        return;
      }
      playerEngine.setRepeatMode('one');
      if (snap.currentTrackId !== track.id) {
        await playTrack(track, contextTracks);
      } else if (!snap.isPlaying) {
        await playerEngine.togglePlay();
      }
      showToast(`Looping "${track.title}"`, 'success');
    },
    [playTrack, showToast]
  );
  const loopPlaylist = useCallback(
    async (list: Track[]) => {
      if (list.length === 0) return;
      const snap = playerEngine.getSnapshot();
      const ids = list.map((t) => t.id);
      const isSameQueue =
        snap.queue.length === ids.length && ids.every((id) => snap.queue.includes(id));

      if (isSameQueue && snap.repeatMode === 'all') {
        playerEngine.setRepeatMode('off');
        showToast('Playlist loop off');
        return;
      }
      playerEngine.setRepeatMode('all');
      if (!isSameQueue || !snap.currentTrackId) {
        await playTracksList(list, 0, false);
      } else if (!snap.isPlaying) {
        await playerEngine.togglePlay();
      }
      showToast('Looping playlist', 'success');
    },
    [playTracksList, showToast]
  );
  const setPlaybackRate = useCallback(
    (rate: number) => {
      playerEngine.setPlaybackRate(rate);
      setSettings((prev) => {
        const updated = { ...prev, playbackRate: rate };
        void storageService.saveSettings(updated);
        return updated;
      });
    },
    []
  );

  const playNextInQueue = useCallback(
    (track: Track) => {
      registerRemoteTracks([track]);
      trackMapRef.current.set(track.id, track);
      if (track.sourceType === 'audius') void ensureRemoteTrackPersisted(track);
      playerEngine.playNext(track.id);
      showToast(`"${track.title}" will play next`, 'success');
    },
    [registerRemoteTracks, ensureRemoteTrackPersisted, showToast]
  );

  const addToQueue = useCallback(
    (track: Track) => {
      registerRemoteTracks([track]);
      trackMapRef.current.set(track.id, track);
      if (track.sourceType === 'audius') void ensureRemoteTrackPersisted(track);
      playerEngine.addToQueue(track.id);
      showToast(`Added "${track.title}" to queue`, 'success');
    },
    [registerRemoteTracks, ensureRemoteTrackPersisted, showToast]
  );

  const removeFromQueue = useCallback((index: number) => playerEngine.removeFromQueue(index), []);
  const reorderQueue = useCallback(
    (from: number, to: number) => playerEngine.reorderQueue(from, to),
    []
  );
  const jumpToQueueIndex = useCallback((index: number) => playerEngine.jumpToQueueIndex(index), []);
  const clearUpcomingQueue = useCallback(() => {
    playerEngine.clearUpcoming();
    showToast('Cleared upcoming queue');
  }, [showToast]);

  // MediaSession integration for Android lock-screen & notification controls
  const mediaCallbacks = useMemo(
    () => ({
      onPlay: () => void playerEngine.togglePlay(),
      onPause: () => playerEngine.pause(),
      onPrevious: () => void playerEngine.previous(),
      onNext: () => void playerEngine.next(false),
      onSeekTo: (time: number) => playerEngine.seek(time),
      onSeekBackward: (offset = 10) =>
        playerEngine.seek(Math.max(0, playerEngine.getSnapshot().currentTime - offset)),
      onSeekForward: (offset = 10) =>
        playerEngine.seek(playerEngine.getSnapshot().currentTime + offset),
    }),
    []
  );
  useMediaSession(currentTrack, player, mediaCallbacks);

  // Likes
  const isLiked = useCallback(
    (trackId: string) => likedTrackIds.includes(trackId),
    [likedTrackIds]
  );

  const toggleLike = useCallback(
    (track: Track) => {
      registerRemoteTracks([track]);
      if (track.sourceType === 'audius') {
        void ensureRemoteTrackPersisted(track);
      }
      const prev = likedTrackIdsRef.current;
      const exists = prev.includes(track.id);
      const nextIds = exists ? prev.filter((id) => id !== track.id) : [track.id, ...prev];
      likedTrackIdsRef.current = nextIds;
      setLikedTrackIds(nextIds);
      void storageService.saveLikedTrackIds(nextIds);
      showToast(
        exists ? `Removed "${track.title}" from Liked Songs` : `Saved "${track.title}" to Liked Songs`,
        exists ? 'default' : 'success'
      );
    },
    [registerRemoteTracks, ensureRemoteTrackPersisted, showToast]
  );

  // Playlists (always persist directly to IndexedDB outside deferred React 19 state updaters)
  const createPlaylist = useCallback(
    async (name: string, description?: string): Promise<Playlist> => {
      const now = Date.now();
      const playlist: Playlist = {
        id: `pl-${crypto.randomUUID ? crypto.randomUUID() : `${now}-${Math.random().toString(36).slice(2, 7)}`}`,
        name: name.trim() || 'Untitled Playlist',
        description: description?.trim() || undefined,
        trackIds: [],
        createdAt: now,
        updatedAt: now,
      };
      const nextPls = [...playlistsRef.current, playlist];
      playlistsRef.current = nextPls;
      setPlaylists(nextPls);
      await storageService.savePlaylist(playlist);
      await storageService.savePlaylistOrder(nextPls.map((p) => p.id));
      showToast(`Created playlist "${playlist.name}"`, 'success');
      return playlist;
    },
    [showToast]
  );

  const updatePlaylist = useCallback(
    async (id: string, updates: Partial<Pick<Playlist, 'name' | 'description' | 'coverUrl'>>) => {
      const existing = playlistsRef.current.find((p) => p.id === id);
      if (!existing) return;
      const updated: Playlist = { ...existing, ...updates, updatedAt: Date.now() };
      const nextPls = playlistsRef.current.map((p) => (p.id === id ? updated : p));
      playlistsRef.current = nextPls;
      setPlaylists(nextPls);
      await storageService.savePlaylist(updated);
      showToast('Playlist updated', 'success');
    },
    [showToast]
  );

  const deletePlaylist = useCallback(
    async (id: string) => {
      const nextPls = playlistsRef.current.filter((p) => p.id !== id);
      playlistsRef.current = nextPls;
      setPlaylists(nextPls);
      await storageService.deletePlaylist(id);
      setRoute((prev) =>
        prev.page === 'playlist' && prev.playlistId === id ? { page: 'library', filter: 'playlists' } : prev
      );
      showToast('Playlist deleted');
    },
    [showToast]
  );

  const reorderPlaylists = useCallback(async (fromIndex: number, toIndex: number) => {
    const prev = playlistsRef.current;
    if (
      fromIndex === toIndex ||
      fromIndex < 0 ||
      toIndex < 0 ||
      fromIndex >= prev.length ||
      toIndex >= prev.length
    ) {
      return;
    }
    const next = prev.slice();
    const [moved] = next.splice(fromIndex, 1);
    next.splice(toIndex, 0, moved);
    playlistsRef.current = next;
    setPlaylists(next);
    await storageService.savePlaylistOrder(next.map((p) => p.id));
  }, []);

  const addTrackToPlaylist = useCallback(
    async (playlistId: string, track: Track) => {
      registerRemoteTracks([track]);
      if (track.sourceType === 'audius') {
        await ensureRemoteTrackPersisted(track);
      }
      const existing = playlistsRef.current.find((p) => p.id === playlistId);
      if (!existing) return;
      if (existing.trackIds.includes(track.id)) {
        showToast('Track is already in this playlist', 'warning');
        return;
      }
      const updated: Playlist = {
        ...existing,
        trackIds: [...existing.trackIds, track.id],
        updatedAt: Date.now(),
      };
      const nextPls = playlistsRef.current.map((p) => (p.id === playlistId ? updated : p));
      playlistsRef.current = nextPls;
      setPlaylists(nextPls);
      await storageService.savePlaylist(updated);
      showToast(`Added to "${updated.name}"`, 'success');
    },
    [registerRemoteTracks, ensureRemoteTrackPersisted, showToast]
  );

  const removeTrackFromPlaylist = useCallback(
    async (playlistId: string, trackId: string) => {
      const existing = playlistsRef.current.find((p) => p.id === playlistId);
      if (!existing) return;
      const updated: Playlist = {
        ...existing,
        trackIds: existing.trackIds.filter((id) => id !== trackId),
        updatedAt: Date.now(),
      };
      const nextPls = playlistsRef.current.map((p) => (p.id === playlistId ? updated : p));
      playlistsRef.current = nextPls;
      setPlaylists(nextPls);
      await storageService.savePlaylist(updated);
      showToast('Removed from playlist');
    },
    [showToast]
  );

  const moveTrackInPlaylist = useCallback(
    async (playlistId: string, fromIndex: number, toIndex: number) => {
      const existing = playlistsRef.current.find((p) => p.id === playlistId);
      if (!existing) return;
      const ids = existing.trackIds.slice();
      if (fromIndex < 0 || toIndex < 0 || fromIndex >= ids.length || toIndex >= ids.length) return;
      const [moved] = ids.splice(fromIndex, 1);
      ids.splice(toIndex, 0, moved);
      const updated: Playlist = { ...existing, trackIds: ids, updatedAt: Date.now() };
      const nextPls = playlistsRef.current.map((p) => (p.id === playlistId ? updated : p));
      playlistsRef.current = nextPls;
      setPlaylists(nextPls);
      await storageService.savePlaylist(updated);
    },
    []
  );

  // Local audio file import
  const importFiles = useCallback(
    async (input: FileList | File[]) => {
      const files = Array.from(input);
      if (files.length === 0) return;

      setImportProgress({ current: 1, total: files.length, fileName: files[0].name });
      try {
        const result = await storageService.importAudioFiles(files, {
          skipDuplicates: settings.skipDuplicates,
          onProgress: (current, total, fileName) => setImportProgress({ current, total, fileName }),
        });

        if (result.added.length > 0) {
          setStoredTracks((prev) => [...result.added, ...prev]);
          await refreshStorageStats();
          showToast(
            `Imported ${result.added.length} track${result.added.length > 1 ? 's' : ''}`,
            'success'
          );
        }
        if (result.skipped.length > 0) {
          showToast(
            `Skipped ${result.skipped.length} duplicate file${result.skipped.length > 1 ? 's' : ''}`,
            'warning'
          );
        }
        if (result.failed.length > 0) {
          showToast(
            `Could not import ${result.failed.length} file${result.failed.length > 1 ? 's' : ''}`,
            'error'
          );
        }
      } finally {
        setImportProgress(null);
      }
    },
    [settings.skipDuplicates, refreshStorageStats, showToast]
  );

  const openFilePicker = useCallback(() => {
    fileInputRef.current?.click();
  }, []);

  const deleteLocalTrack = useCallback(
    async (trackId: string) => {
      await storageService.deleteLocalTrack(trackId);
      playerEngine.handleTrackDeleted(trackId);
      setStoredTracks((prev) => prev.filter((t) => t.id !== trackId));
      const nextLikes = likedTrackIdsRef.current.filter((id) => id !== trackId);
      likedTrackIdsRef.current = nextLikes;
      setLikedTrackIds(nextLikes);
      void storageService.saveLikedTrackIds(nextLikes);

      const updatedPlaylists: Playlist[] = [];
      const nextPls = playlistsRef.current.map((p) => {
        if (!p.trackIds.includes(trackId)) return p;
        const updated = { ...p, trackIds: p.trackIds.filter((id) => id !== trackId), updatedAt: Date.now() };
        updatedPlaylists.push(updated);
        return updated;
      });
      playlistsRef.current = nextPls;
      setPlaylists(nextPls);
      await Promise.all(updatedPlaylists.map((p) => storageService.savePlaylist(p)));
      setHistory((prev) => {
        const next = prev.filter((h) => h.trackId !== trackId);
        void storageService.saveHistory(next);
        return next;
      });
      await refreshStorageStats();
      showToast('Deleted local track');
    },
    [refreshStorageStats, showToast]
  );

  const clearAllLocalTracks = useCallback(async () => {
    const localIds = new Set(storedTracks.filter((t) => t.sourceType === 'local').map((t) => t.id));
    await storageService.clearAllLocalTracks();
    for (const id of localIds) {
      playerEngine.handleTrackDeleted(id);
    }
    setStoredTracks((prev) => prev.filter((t) => t.sourceType !== 'local'));
    const nextLikes = likedTrackIdsRef.current.filter((id) => !localIds.has(id));
    likedTrackIdsRef.current = nextLikes;
    setLikedTrackIds(nextLikes);
    void storageService.saveLikedTrackIds(nextLikes);

    const updatedPlaylists: Playlist[] = [];
    const nextPls = playlistsRef.current.map((p) => {
      const filtered = p.trackIds.filter((id) => !localIds.has(id));
      if (filtered.length === p.trackIds.length) return p;
      const updated = { ...p, trackIds: filtered, updatedAt: Date.now() };
      updatedPlaylists.push(updated);
      return updated;
    });
    playlistsRef.current = nextPls;
    setPlaylists(nextPls);
    await Promise.all(updatedPlaylists.map((p) => storageService.savePlaylist(p)));
    await refreshStorageStats();
    showToast('Cleared all local audio files');
  }, [storedTracks, refreshStorageStats, showToast]);

  const clearHistory = useCallback(async () => {
    setHistory([]);
    await storageService.saveHistory([]);
    showToast('Playback history cleared');
  }, [showToast]);

  const updateSettings = useCallback(async (partial: Partial<UserSettings>) => {
    setSettings((prev) => {
      const next = { ...prev, ...partial };
      void storageService.saveSettings(next);
      return next;
    });
  }, []);

  const exportBackup = useCallback(async () => {
    const backup = await storageService.exportBackup();
    const blob = new Blob([JSON.stringify(backup, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `spotifi-backup-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    showToast('Backup exported as JSON', 'success');
  }, [showToast]);

  const importBackupFile = useCallback(
    async (file: File) => {
      try {
        const text = await file.text();
        const data = JSON.parse(text) as LibraryBackup;
        if ((data.app !== 'Spotifi' && data.app !== 'Spotizy') || !Array.isArray(data.playlists)) {
          showToast('Invalid Spotifi backup file', 'error');
          return;
        }
        const summary = await storageService.importBackup(data);
        const [pls, likes, stored, userSettings] = await Promise.all([
          storageService.getPlaylists(),
          storageService.getLikedTrackIds(),
          storageService.getAllStoredTracks(),
          storageService.getSettings(),
        ]);
        setPlaylists(pls);
        setLikedTrackIds(likes);
        setStoredTracks(stored);
        setSettings(userSettings);
        showToast(
          `Restored ${summary.playlists} playlist${summary.playlists === 1 ? '' : 's'}`,
          'success'
        );
      } catch {
        showToast('Failed to read backup file', 'error');
      }
    },
    [showToast]
  );

  const navigate = useCallback((nextRoute: AppRoute) => {
    setRoute(nextRoute);
    setQueueDrawerOpen(false);
  }, []);

  const value: SpotizyContextValue = {
    isReady,
    route,
    navigate,
    tracks,
    trackMap,
    playlists,
    likedTrackIds,
    history,
    settings,
    storageStats,
    player,
    currentTrack,
    activeQueueTracks,
    playTrack,
    playTracksList,
    togglePlay,
    seek,
    seekBy,
    next,
    previous,
    setVolume,
    toggleMute,
    toggleShuffle,
    setRepeatMode,
    cycleRepeatMode,
    toggleLoopTrack,
    loopPlaylist,
    setPlaybackRate,
    playNextInQueue,
    addToQueue,
    removeFromQueue,
    reorderQueue,
    jumpToQueueIndex,
    clearUpcomingQueue,
    toggleLike,
    isLiked,
    createPlaylist,
    updatePlaylist,
    deletePlaylist,
    reorderPlaylists,
    addTrackToPlaylist,
    removeTrackFromPlaylist,
    moveTrackInPlaylist,
    importFiles,
    openFilePicker,
    deleteLocalTrack,
    clearAllLocalTracks,
    clearHistory,
    updateSettings,
    exportBackup,
    importBackupFile,
    refreshStorageStats,
    isFullPlayerOpen,
    setFullPlayerOpen,
    isQueueDrawerOpen,
    setQueueDrawerOpen,
    createPlaylistModalOpen,
    setCreatePlaylistModalOpen,
    playlistPickerTrack,
    setPlaylistPickerTrack,
    editingPlaylist,
    setEditingPlaylist,
    importProgress,
    toasts,
    showToast,
    dismissToast,
    registerRemoteTracks,
  };

  return (
    <SpotizyContext.Provider value={value}>
      {children}
      {/* Hidden global audio file input for mobile & desktop import */}
      <input
        ref={fileInputRef}
        type="file"
        multiple
        accept=".mp3,.flac,.m4a,.wav,.ogg,.aac,.opus,audio/*"
        className="hidden"
        onChange={(e) => {
          if (e.target.files && e.target.files.length > 0) {
            void importFiles(e.target.files);
          }
          e.target.value = '';
        }}
      />
    </SpotizyContext.Provider>
  );
};

export function useSpotizy(): SpotizyContextValue {
  const ctx = useContext(SpotizyContext);
  if (!ctx) throw new Error('useSpotizy must be used within SpotizyProvider');
  return ctx;
}
