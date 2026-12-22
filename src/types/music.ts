export type SourceType = 'starter' | 'local' | 'audius';

export interface Track {
  id: string;
  title: string;
  artist: string;
  album?: string;
  duration: number; // seconds
  coverUrl?: string; // URL, data URI, or blob URL reference
  sourceType: SourceType;
  src: string; // direct URL for starter/audius, or IndexedDB key for local
  addedAt: number;
  accentColor?: string;
  /** Used for duplicate detection on local imports */
  fingerprint?: string;
  /** File size in bytes for local files */
  fileSize?: number;
  mimeType?: string;
}

export interface Playlist {
  id: string;
  name: string;
  description?: string;
  coverUrl?: string;
  trackIds: string[];
  createdAt: number;
  updatedAt: number;
}

export interface PlayerState {
  currentTrackId: string | null;
  queue: string[]; // original ordered track IDs
  shuffleOrder: string[]; // active Fisher-Yates shuffled IDs
  queueIndex: number;
  history: string[];
  isPlaying: boolean;
  isShuffle: boolean;
  repeatMode: 'off' | 'all' | 'one';
  volume: number;
  isMuted: boolean;
  currentTime: number;
}

export interface HistoryEntry {
  trackId: string;
  playedAt: number;
}

export interface UserSettings {
  autoResume: boolean;
  playbackRate: number;
  skipDuplicates: boolean;
  defaultDiscoverGenre: string;
}

export interface ImportResult {
  added: Track[];
  skipped: string[];
  failed: { name: string; reason: string }[];
}

export interface StorageStats {
  localTrackCount: number;
  audioBytes: number;
  coverBytes: number;
  totalBytes: number;
  quotaBytes?: number;
  usageBytes?: number;
}

export interface LibraryBackup {
  version: number;
  exportedAt: number;
  app: 'Spotifi' | 'Spotizy';
  playlists: Playlist[];
  likedTrackIds: string[];
  history: HistoryEntry[];
  settings: UserSettings;
  /** Non-local track metadata (starter & audius) referenced by playlists/likes */
  remoteTracks: Track[];
}

export type AppRoute =
  | { page: 'home' }
  | { page: 'search'; query?: string }
  | { page: 'library'; filter?: 'all' | 'playlists' | 'local' | 'liked' }
  | { page: 'playlist'; playlistId: string }
  | { page: 'discover' }
  | { page: 'settings' };
