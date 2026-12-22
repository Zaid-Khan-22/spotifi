import { openDB, type DBSchema, type IDBPDatabase } from 'idb';
import type {
  HistoryEntry,
  ImportResult,
  LibraryBackup,
  PlayerState,
  Playlist,
  StorageStats,
  Track,
  UserSettings,
} from '../types/music';
import { computeTrackFingerprint, parseAudioFile } from './metadataParser';

const DB_NAME = 'spotizy-db';
const DB_VERSION = 1;

export const DEFAULT_USER_SETTINGS: UserSettings = {
  autoResume: true,
  playbackRate: 1,
  skipDuplicates: true,
  defaultDiscoverGenre: 'Electronic',
};

export const DEFAULT_PLAYER_STATE: PlayerState = {
  currentTrackId: null,
  queue: [],
  shuffleOrder: [],
  queueIndex: -1,
  history: [],
  isPlaying: false,
  isShuffle: false,
  repeatMode: 'off',
  volume: 0.85,
  isMuted: false,
  currentTime: 0,
};

interface SpotizyDB extends DBSchema {
  tracks: {
    key: string;
    value: Track;
    indexes: { 'by-source': string; 'by-fingerprint': string };
  };
  audioBlobs: {
    key: string;
    value: Blob;
  };
  coverBlobs: {
    key: string;
    value: Blob;
  };
  playlists: {
    key: string;
    value: Playlist;
  };
  kv: {
    key: string;
    value: unknown;
  };
}

class StorageService {
  private dbPromise: Promise<IDBPDatabase<SpotizyDB>> | null = null;
  private audioUrlCache = new Map<string, string>();
  private coverUrlCache = new Map<string, string>();

  private getDB(): Promise<IDBPDatabase<SpotizyDB>> {
    if (!this.dbPromise) {
      this.dbPromise = openDB<SpotizyDB>(DB_NAME, DB_VERSION, {
        upgrade(db) {
          if (!db.objectStoreNames.contains('tracks')) {
            const trackStore = db.createObjectStore('tracks', { keyPath: 'id' });
            trackStore.createIndex('by-source', 'sourceType');
            trackStore.createIndex('by-fingerprint', 'fingerprint');
          }
          if (!db.objectStoreNames.contains('audioBlobs')) {
            db.createObjectStore('audioBlobs');
          }
          if (!db.objectStoreNames.contains('coverBlobs')) {
            db.createObjectStore('coverBlobs');
          }
          if (!db.objectStoreNames.contains('playlists')) {
            db.createObjectStore('playlists', { keyPath: 'id' });
          }
          if (!db.objectStoreNames.contains('kv')) {
            db.createObjectStore('kv');
          }
        },
      });
    }
    return this.dbPromise;
  }

  // --- Starter catalog ---
  async loadStarterCatalog(): Promise<Track[]> {
    try {
      const response = await fetch('./starter/catalog.json', { cache: 'force-cache' });
      if (!response.ok) return [];
      const data = (await response.json()) as Track[];
      return Array.isArray(data) ? data : [];
    } catch {
      return [];
    }
  }

  // --- Object URL lifecycle management ---
  async getAudioUrl(trackKey: string): Promise<string | null> {
    const cached = this.audioUrlCache.get(trackKey);
    if (cached) return cached;

    const db = await this.getDB();
    const blob = await db.get('audioBlobs', trackKey);
    if (!blob) return null;

    const url = URL.createObjectURL(blob);
    this.audioUrlCache.set(trackKey, url);
    return url;
  }

  revokeAudioUrl(trackKey: string): void {
    const url = this.audioUrlCache.get(trackKey);
    if (url) {
      URL.revokeObjectURL(url);
      this.audioUrlCache.delete(trackKey);
    }
  }

  async getCoverUrl(trackId: string): Promise<string | null> {
    const cached = this.coverUrlCache.get(trackId);
    if (cached) return cached;

    const db = await this.getDB();
    const blob = await db.get('coverBlobs', trackId);
    if (!blob) return null;

    const url = URL.createObjectURL(blob);
    this.coverUrlCache.set(trackId, url);
    return url;
  }

  revokeCoverUrl(trackId: string): void {
    const url = this.coverUrlCache.get(trackId);
    if (url) {
      URL.revokeObjectURL(url);
      this.coverUrlCache.delete(trackId);
    }
  }

  revokeAllUrls(): void {
    for (const url of this.audioUrlCache.values()) URL.revokeObjectURL(url);
    for (const url of this.coverUrlCache.values()) URL.revokeObjectURL(url);
    this.audioUrlCache.clear();
    this.coverUrlCache.clear();
  }

  // --- Tracks ---
  async getAllStoredTracks(): Promise<Track[]> {
    const db = await this.getDB();
    const tracks = await db.getAll('tracks');

    // Hydrate cover object URLs for local tracks that have stored cover blobs
    const hydrated = await Promise.all(
      tracks.map(async (track) => {
        if (track.sourceType === 'local' && !track.coverUrl) {
          const coverUrl = await this.getCoverUrl(track.id);
          if (coverUrl) return { ...track, coverUrl };
        }
        return track;
      })
    );

    return hydrated.sort((a, b) => b.addedAt - a.addedAt);
  }

  async saveRemoteTrack(track: Track): Promise<void> {
    const db = await this.getDB();
    await db.put('tracks', track);
  }

  async importAudioFiles(
    files: File[],
    options?: { skipDuplicates?: boolean; onProgress?: (current: number, total: number, name: string) => void }
  ): Promise<ImportResult> {
    const db = await this.getDB();
    const skipDuplicates = options?.skipDuplicates ?? true;
    const result: ImportResult = { added: [], skipped: [], failed: [] };

    const acceptedExt = /\.(mp3|flac|m4a|wav|ogg|aac|opus)$/i;
    const validFiles = files.filter(
      (f) => f.type.startsWith('audio/') || acceptedExt.test(f.name)
    );
    const rejected = files.filter((f) => !validFiles.includes(f));
    for (const r of rejected) {
      result.failed.push({ name: r.name, reason: 'Unsupported file format' });
    }

    const existingTracks = await db.getAllFromIndex('tracks', 'by-source', 'local');
    const existingFingerprints = new Set(
      existingTracks.map((t) => t.fingerprint).filter(Boolean) as string[]
    );

    for (let i = 0; i < validFiles.length; i++) {
      const file = validFiles[i];
      options?.onProgress?.(i + 1, validFiles.length, file.name);

      try {
        const fingerprint = await computeTrackFingerprint(file);
        if (skipDuplicates && existingFingerprints.has(fingerprint)) {
          result.skipped.push(file.name);
          continue;
        }

        const id = `local-${crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`}`;
        const parsed = await parseAudioFile(file);

        let coverUrl = parsed.coverUrl;
        if (parsed.coverBlob) {
          await db.put('coverBlobs', parsed.coverBlob, id);
          coverUrl = URL.createObjectURL(parsed.coverBlob);
          this.coverUrlCache.set(id, coverUrl);
        }

        await db.put('audioBlobs', file, id);

        const storedTrack: Track = {
          id,
          title: parsed.title,
          artist: parsed.artist,
          album: parsed.album,
          duration: parsed.duration,
          // Keep coverUrl blank in DB if backed by coverBlobs so stale blob URLs are never persisted
          coverUrl: parsed.coverBlob ? '' : coverUrl,
          sourceType: 'local',
          src: id,
          addedAt: Date.now(),
          accentColor: parsed.accentColor,
          fingerprint,
          fileSize: file.size,
          mimeType: file.type || undefined,
        };

        await db.put('tracks', storedTrack);
        existingFingerprints.add(fingerprint);

        result.added.push({ ...storedTrack, coverUrl });
      } catch (err) {
        result.failed.push({
          name: file.name,
          reason: err instanceof Error ? err.message : 'Failed to parse audio file',
        });
      }
    }

    return result;
  }

  async deleteLocalTrack(trackId: string): Promise<void> {
    const db = await this.getDB();
    this.revokeAudioUrl(trackId);
    this.revokeCoverUrl(trackId);
    const tx = db.transaction(['tracks', 'audioBlobs', 'coverBlobs'], 'readwrite');
    await Promise.all([
      tx.objectStore('tracks').delete(trackId),
      tx.objectStore('audioBlobs').delete(trackId),
      tx.objectStore('coverBlobs').delete(trackId),
      tx.done,
    ]);
  }

  async clearAllLocalTracks(): Promise<void> {
    const db = await this.getDB();
    const localTracks = await db.getAllFromIndex('tracks', 'by-source', 'local');
    for (const track of localTracks) {
      this.revokeAudioUrl(track.id);
      this.revokeCoverUrl(track.id);
    }
    const tx = db.transaction(['tracks', 'audioBlobs', 'coverBlobs'], 'readwrite');
    await Promise.all([
      ...localTracks.map((t) => tx.objectStore('tracks').delete(t.id)),
      tx.objectStore('audioBlobs').clear(),
      tx.objectStore('coverBlobs').clear(),
      tx.done,
    ]);
  }

  // --- Playlists ---
  async getPlaylists(): Promise<Playlist[]> {
    const db = await this.getDB();
    const order = (await db.get('kv', 'playlistOrder')) as string[] | undefined;
    const playlists = await db.getAll('playlists');
    if (order && order.length > 0) {
      const rank = new Map(order.map((id, i) => [id, i]));
      return playlists.sort((a, b) => (rank.get(a.id) ?? 9999) - (rank.get(b.id) ?? 9999));
    }
    return playlists.sort((a, b) => a.createdAt - b.createdAt);
  }

  async savePlaylist(playlist: Playlist): Promise<void> {
    const db = await this.getDB();
    await db.put('playlists', playlist);
  }

  async deletePlaylist(playlistId: string): Promise<void> {
    const db = await this.getDB();
    await db.delete('playlists', playlistId);
    const order = (await db.get('kv', 'playlistOrder')) as string[] | undefined;
    if (order) {
      await db.put(
        'kv',
        order.filter((id) => id !== playlistId),
        'playlistOrder'
      );
    }
  }

  async savePlaylistOrder(orderedIds: string[]): Promise<void> {
    const db = await this.getDB();
    await db.put('kv', orderedIds, 'playlistOrder');
  }

  // --- Liked Songs ---
  async getLikedTrackIds(): Promise<string[]> {
    const db = await this.getDB();
    const liked = await db.get('kv', 'likedTrackIds');
    return Array.isArray(liked) ? (liked as string[]) : [];
  }

  async saveLikedTrackIds(ids: string[]): Promise<void> {
    const db = await this.getDB();
    await db.put('kv', ids, 'likedTrackIds');
  }

  // --- History ---
  async getHistory(): Promise<HistoryEntry[]> {
    const db = await this.getDB();
    const history = await db.get('kv', 'history');
    return Array.isArray(history) ? (history as HistoryEntry[]) : [];
  }

  async saveHistory(history: HistoryEntry[]): Promise<void> {
    const db = await this.getDB();
    await db.put('kv', history.slice(0, 100), 'history');
  }

  // --- Player state ---
  async getPlayerState(): Promise<PlayerState> {
    const db = await this.getDB();
    const state = (await db.get('kv', 'playerState')) as Partial<PlayerState> | undefined;
    return {
      ...DEFAULT_PLAYER_STATE,
      ...(state || {}),
      isPlaying: false, // Never force autoplay on reload before user gesture
    };
  }

  async savePlayerState(state: PlayerState): Promise<void> {
    const db = await this.getDB();
    await db.put('kv', { ...state, isPlaying: false }, 'playerState');
  }

  // --- Settings ---
  async getSettings(): Promise<UserSettings> {
    const db = await this.getDB();
    const settings = (await db.get('kv', 'settings')) as Partial<UserSettings> | undefined;
    return { ...DEFAULT_USER_SETTINGS, ...(settings || {}) };
  }

  async saveSettings(settings: UserSettings): Promise<void> {
    const db = await this.getDB();
    await db.put('kv', settings, 'settings');
  }

  // --- Storage Stats ---
  async getStorageStats(): Promise<StorageStats> {
    const db = await this.getDB();
    const localTracks = await db.getAllFromIndex('tracks', 'by-source', 'local');
    let audioBytes = 0;
    let coverBytes = 0;

    const audioCursor = await db.transaction('audioBlobs').store.openCursor();
    let cur = audioCursor;
    while (cur) {
      audioBytes += cur.value?.size ?? 0;
      cur = await cur.continue();
    }

    const coverCursor = await db.transaction('coverBlobs').store.openCursor();
    let cCur = coverCursor;
    while (cCur) {
      coverBytes += cCur.value?.size ?? 0;
      cCur = await cCur.continue();
    }

    let quotaBytes: number | undefined;
    let usageBytes: number | undefined;
    if (navigator.storage?.estimate) {
      try {
        const est = await navigator.storage.estimate();
        quotaBytes = est.quota;
        usageBytes = est.usage;
      } catch {
        // Ignore if unavailable
      }
    }

    return {
      localTrackCount: localTracks.length,
      audioBytes,
      coverBytes,
      totalBytes: audioBytes + coverBytes,
      quotaBytes,
      usageBytes,
    };
  }

  // --- Backup Export / Import ---
  async exportBackup(): Promise<LibraryBackup> {
    const [playlists, likedTrackIds, history, settings, storedTracks] = await Promise.all([
      this.getPlaylists(),
      this.getLikedTrackIds(),
      this.getHistory(),
      this.getSettings(),
      this.getAllStoredTracks(),
    ]);
    return {
      version: 1,
      exportedAt: Date.now(),
      app: 'Spotifi',
      playlists,
      likedTrackIds,
      history,
      settings,
      remoteTracks: storedTracks.filter((t) => t.sourceType !== 'local'),
    };
  }

  async importBackup(backup: LibraryBackup): Promise<{ playlists: number; tracks: number }> {
    const db = await this.getDB();
    let playlistCount = 0;
    let trackCount = 0;

    if (Array.isArray(backup.remoteTracks)) {
      for (const t of backup.remoteTracks) {
        if (t?.id && t?.src && t?.title) {
          await db.put('tracks', t);
          trackCount++;
        }
      }
    }

    if (Array.isArray(backup.playlists)) {
      const existing = await this.getPlaylists();
      const existingIds = new Set(existing.map((p) => p.id));
      const newOrder = existing.map((p) => p.id);
      for (const pl of backup.playlists) {
        if (pl?.id && pl?.name) {
          await db.put('playlists', pl);
          if (!existingIds.has(pl.id)) newOrder.push(pl.id);
          playlistCount++;
        }
      }
      await this.savePlaylistOrder(newOrder);
    }

    if (Array.isArray(backup.likedTrackIds)) {
      const existingLikes = await this.getLikedTrackIds();
      const merged = Array.from(new Set([...existingLikes, ...backup.likedTrackIds]));
      await this.saveLikedTrackIds(merged);
    }

    if (backup.settings) {
      await this.saveSettings({ ...DEFAULT_USER_SETTINGS, ...backup.settings });
    }

    return { playlists: playlistCount, tracks: trackCount };
  }
}

export const storageService = new StorageService();
