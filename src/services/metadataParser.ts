import { parseBlob } from 'music-metadata';
import { generateCoverDataUri, getAccentForSeed, parseFilenameFallback } from '../utils/coverFallback';

export interface ParsedAudioMetadata {
  title: string;
  artist: string;
  album?: string;
  duration: number;
  coverBlob?: Blob;
  coverUrl: string;
  accentColor: string;
}

/**
 * Probes audio duration using a detached HTMLAudioElement if tag metadata omits it.
 */
function probeDurationWithAudio(file: File): Promise<number> {
  return new Promise((resolve) => {
    const url = URL.createObjectURL(file);
    const audio = new Audio();
    audio.preload = 'metadata';

    const cleanup = () => {
      audio.removeEventListener('loadedmetadata', onLoaded);
      audio.removeEventListener('error', onError);
      audio.src = '';
      URL.revokeObjectURL(url);
    };

    const timer = window.setTimeout(() => {
      cleanup();
      resolve(0);
    }, 5000);

    const onLoaded = () => {
      window.clearTimeout(timer);
      const dur = Number.isFinite(audio.duration) ? audio.duration : 0;
      cleanup();
      resolve(dur);
    };

    const onError = () => {
      window.clearTimeout(timer);
      cleanup();
      resolve(0);
    };

    audio.addEventListener('loadedmetadata', onLoaded);
    audio.addEventListener('error', onError);
    audio.src = url;
  });
}

/**
 * Computes a lightweight SHA-256 fingerprint from file name + size + first 64KB chunk
 * for fast duplicate detection without hashing huge FLAC files end-to-end.
 */
export async function computeTrackFingerprint(file: File): Promise<string> {
  try {
    const head = file.slice(0, 65536);
    const tail = file.size > 65536 ? file.slice(Math.max(0, file.size - 16384)) : new Blob();
    const headBuf = await head.arrayBuffer();
    const tailBuf = await tail.arrayBuffer();
    const sizeBytes = new TextEncoder().encode(`${file.size}:${file.name.toLowerCase()}`);

    const combined = new Uint8Array(sizeBytes.length + headBuf.byteLength + tailBuf.byteLength);
    combined.set(sizeBytes, 0);
    combined.set(new Uint8Array(headBuf), sizeBytes.length);
    combined.set(new Uint8Array(tailBuf), sizeBytes.length + headBuf.byteLength);

    if (crypto?.subtle?.digest) {
      const digest = await crypto.subtle.digest('SHA-256', combined);
      return Array.from(new Uint8Array(digest))
        .slice(0, 16)
        .map((b) => b.toString(16).padStart(2, '0'))
        .join('');
    }
  } catch {
    // Fallback below
  }
  return `${file.name.toLowerCase()}::${file.size}::${file.lastModified}`;
}

/**
 * Extracts ID3/MP4/FLAC/OGG tags and embedded cover art completely client-side.
 * Falls back gracefully to cleaned filename & deterministic SVG gradient cover art.
 */
export async function parseAudioFile(file: File): Promise<ParsedAudioMetadata> {
  const fallback = parseFilenameFallback(file.name);
  let title = fallback.title;
  let artist = fallback.artist;
  let album: string | undefined;
  let duration = 0;
  let coverBlob: Blob | undefined;

  try {
    const metadata = await parseBlob(file, { duration: true, skipCovers: false });
    const common = metadata.common;
    const format = metadata.format;

    if (common.title?.trim()) title = common.title.trim();
    if (common.artist?.trim()) {
      artist = common.artist.trim();
    } else if (common.artists && common.artists.length > 0) {
      artist = common.artists.join(', ').trim();
    } else if (common.albumartist?.trim()) {
      artist = common.albumartist.trim();
    }

    if (common.album?.trim()) album = common.album.trim();
    if (typeof format.duration === 'number' && Number.isFinite(format.duration) && format.duration > 0) {
      duration = format.duration;
    }

    const picture = common.picture?.[0];
    if (picture && picture.data && picture.data.byteLength > 0) {
      const bytes = new Uint8Array(picture.data);
      coverBlob = new Blob([bytes], { type: picture.format || 'image/jpeg' });
    }
  } catch {
    // Gracefully fall through to filename + audio duration probe
  }

  if (duration <= 0) {
    duration = await probeDurationWithAudio(file);
  }

  const coverUrl = coverBlob ? '' : generateCoverDataUri(title, artist);
  const accentColor = getAccentForSeed(`${title}|${artist}`);

  return {
    title,
    artist,
    album,
    duration,
    coverBlob,
    coverUrl,
    accentColor,
  };
}
