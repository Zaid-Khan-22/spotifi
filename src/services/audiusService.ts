import type { Track } from '../types/music';
import { generateCoverDataUri, getAccentForSeed } from '../utils/coverFallback';

const APP_NAME = 'spotifi_player';
const FALLBACK_HOSTS = [
  'https://discoveryprovider.audius.co',
  'https://discoveryprovider2.audius.co',
  'https://discoveryprovider3.audius.co',
];

let cachedHost: string | null = null;

interface AudiusRawTrack {
  id: string;
  title: string;
  duration: number;
  genre?: string;
  user?: {
    name?: string;
    handle?: string;
  };
  artwork?: {
    '150x150'?: string;
    '480x480'?: string;
    '1000x1000'?: string;
  };
  release_date?: string;
  created_at?: string;
}

async function resolveAudiusHost(signal?: AbortSignal): Promise<string> {
  if (cachedHost) return cachedHost;
  try {
    const res = await fetch('https://api.audius.co', { signal });
    if (res.ok) {
      const json = (await res.json()) as { data?: string[] };
      if (Array.isArray(json.data) && json.data.length > 0) {
        cachedHost = json.data[0].replace(/\/$/, '');
        return cachedHost;
      }
    }
  } catch {
    // Fall through to fallback host list
  }
  return FALLBACK_HOSTS[0];
}

function normalizeAudiusTrack(raw: AudiusRawTrack, host: string): Track {
  const title = raw.title?.trim() || 'Untitled Stream';
  const artist = raw.user?.name?.trim() || raw.user?.handle?.trim() || 'Independent Artist';
  const coverUrl =
    raw.artwork?.['480x480'] ||
    raw.artwork?.['1000x1000'] ||
    raw.artwork?.['150x150'] ||
    generateCoverDataUri(title, artist);

  return {
    id: `audius-${raw.id}`,
    title,
    artist,
    album: raw.genre || 'Audius Indie',
    duration: Number.isFinite(raw.duration) ? raw.duration : 0,
    coverUrl,
    sourceType: 'audius',
    src: `${host}/v1/tracks/${encodeURIComponent(raw.id)}/stream?app_name=${APP_NAME}`,
    addedAt: Date.now(),
    accentColor: getAccentForSeed(`${title}|${artist}`),
  };
}

async function fetchFromHost(path: string, signal?: AbortSignal): Promise<{ tracks: AudiusRawTrack[]; host: string }> {
  if (!navigator.onLine) {
    throw new Error('OFFLINE');
  }

  const primary = await resolveAudiusHost(signal);
  const candidates = [primary, ...FALLBACK_HOSTS.filter((h) => h !== primary)];

  let lastError: unknown;
  for (const host of candidates) {
    try {
      const res = await fetch(`${host}${path}`, { signal });
      if (!res.ok) {
        lastError = new Error(`HTTP ${res.status}`);
        continue;
      }
      const json = (await res.json()) as { data?: AudiusRawTrack[] };
      cachedHost = host;
      return {
        tracks: Array.isArray(json.data) ? json.data : [],
        host,
      };
    } catch (err) {
      if (err instanceof Error && err.name === 'AbortError') throw err;
      lastError = err;
    }
  }

  throw lastError instanceof Error ? lastError : new Error('Failed to reach Audius catalog.');
}

export const DISCOVER_GENRES = [
  'All Genres',
  'Electronic',
  'Lo-Fi',
  'Ambient',
  'Hip-Hop/Rap',
  'House',
  'Downtempo',
  'Synthwave',
  'Acoustic',
];

export async function getTrendingTracks(genre?: string, signal?: AbortSignal): Promise<Track[]> {
  const params = new URLSearchParams({
    app_name: APP_NAME,
    limit: '24',
  });
  if (genre && genre !== 'All Genres') {
    params.set('genre', genre);
  }
  const { tracks, host } = await fetchFromHost(`/v1/tracks/trending?${params.toString()}`, signal);
  return tracks.map((raw) => normalizeAudiusTrack(raw, host));
}

export async function searchAudiusTracks(query: string, signal?: AbortSignal): Promise<Track[]> {
  const trimmed = query.trim();
  if (!trimmed) return getTrendingTracks(undefined, signal);

  const params = new URLSearchParams({
    query: trimmed,
    app_name: APP_NAME,
    limit: '24',
  });
  const { tracks, host } = await fetchFromHost(`/v1/tracks/search?${params.toString()}`, signal);
  return tracks.map((raw) => normalizeAudiusTrack(raw, host));
}
