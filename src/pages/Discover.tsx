import React, { useCallback, useEffect, useState } from 'react';
import {
  Compass,
  Play,
  RefreshCw,
  Search,
  WifiOff,
  X,
} from 'lucide-react';
import type { Track } from '../types/music';
import {
  DISCOVER_GENRES,
  getTrendingTracks,
  searchAudiusTracks,
} from '../services/audiusService';
import { useSpotizy } from '../context/SpotizyContext';
import { useOnlineStatus } from '../hooks/useOnlineStatus';
import { TrackRow } from '../components/TrackRow';

export const Discover: React.FC = () => {
  const { settings, registerRemoteTracks, playTracksList, navigate } = useSpotizy();
  const isOnline = useOnlineStatus();

  const [genre, setGenre] = useState(settings.defaultDiscoverGenre || 'Electronic');
  const [query, setQuery] = useState('');
  const [activeQuery, setActiveQuery] = useState('');
  const [tracks, setTracks] = useState<Track[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadTracks = useCallback(
    async (selectedGenre: string, searchText: string, signal?: AbortSignal) => {
      if (!navigator.onLine) {
        setError('OFFLINE');
        setLoading(false);
        return;
      }
      setLoading(true);
      setError(null);
      try {
        const result = searchText.trim()
          ? await searchAudiusTracks(searchText, signal)
          : await getTrendingTracks(selectedGenre, signal);
        setTracks(result);
        registerRemoteTracks(result);
      } catch (err) {
        if (err instanceof Error && err.name === 'AbortError') return;
        setError(
          err instanceof Error && err.message === 'OFFLINE'
            ? 'OFFLINE'
            : 'Unable to reach Audius open catalog right now. Your offline library still works normally.'
        );
      } finally {
        setLoading(false);
      }
    },
    [registerRemoteTracks]
  );

  useEffect(() => {
    const controller = new AbortController();
    void loadTracks(genre, activeQuery, controller.signal);
    return () => controller.abort();
  }, [genre, activeQuery, loadTracks, isOnline]);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    setActiveQuery(query.trim());
  };

  return (
    <div className="space-y-6 pb-8 animate-fade-in">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-widest text-violet-400">
            <Compass className="h-3.5 w-3.5" />
            Free • No-key Audius Open Catalog
          </p>
          <h1 className="mt-1 text-2xl sm:text-3xl font-extrabold tracking-tight text-white">
            Discover Indie Music
          </h1>
          <p className="mt-1 text-xs sm:text-sm text-zinc-400">
            Stream independent artists directly into your Spotifi queue, likes, and playlists.
          </p>
        </div>

        <button
          type="button"
          onClick={() => void loadTracks(genre, activeQuery)}
          disabled={loading}
          className="flex h-10 items-center gap-2 rounded-full border border-white/10 bg-white/[0.06] px-4 text-xs font-semibold text-zinc-200 hover:bg-white/[0.12] disabled:opacity-50"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
          Refresh
        </button>
      </div>

      {/* Search Bar */}
      <form onSubmit={handleSearch} className="flex gap-2">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search indie artists, remixes, lo-fi beats on Audius..."
            className="h-11 w-full rounded-full border border-white/10 bg-[#181820] pl-11 pr-10 text-sm text-white placeholder-zinc-500 outline-none focus:border-violet-400"
          />
          {query && (
            <button
              type="button"
              onClick={() => {
                setQuery('');
                setActiveQuery('');
              }}
              className="absolute right-2 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full text-zinc-400 hover:bg-white/10 hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>
        <button
          type="submit"
          className="h-11 rounded-full bg-white px-5 text-sm font-bold text-black hover:bg-zinc-200"
        >
          Search
        </button>
      </form>

      {/* Genre Chips */}
      {!activeQuery && (
        <div className="flex gap-2 overflow-x-auto pb-1 no-scrollbar">
          {DISCOVER_GENRES.map((g) => {
            const active = genre === g;
            return (
              <button
                key={g}
                type="button"
                onClick={() => setGenre(g)}
                className={`h-9 shrink-0 rounded-full px-4 text-xs font-semibold transition-all ${
                  active
                    ? 'bg-violet-500 text-white shadow'
                    : 'bg-white/[0.07] text-zinc-300 hover:bg-white/[0.13]'
                }`}
              >
                {g}
              </button>
            );
          })}
        </div>
      )}

      {/* Offline / Error State */}
      {(!isOnline || error) && (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-amber-500/20 bg-amber-500/[0.06] px-6 py-12 text-center">
          <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-amber-500/15 text-amber-300">
            <WifiOff className="h-6 w-6" />
          </div>
          <h3 className="text-base font-bold text-white">
            {error === 'OFFLINE' || !isOnline ? "You're currently offline" : 'Discover stream unavailable'}
          </h3>
          <p className="mt-1 max-w-md text-xs sm:text-sm text-zinc-400">
            {error === 'OFFLINE' || !isOnline
              ? 'No internet connection detected. All imported MP3/FLAC files and starter tracks continue playing offline without interruption.'
              : error}
          </p>
          <div className="mt-5 flex flex-wrap justify-center gap-2.5">
            <button
              type="button"
              onClick={() => navigate({ page: 'library', filter: 'local' })}
              className="h-10 rounded-full bg-[#1ed760] px-5 text-sm font-bold text-black"
            >
              Open Offline Library
            </button>
            <button
              type="button"
              onClick={() => void loadTracks(genre, activeQuery)}
              className="h-10 rounded-full border border-white/15 bg-white/[0.06] px-5 text-sm font-semibold text-white"
            >
              Try Again
            </button>
          </div>
        </div>
      )}

      {/* Loading Skeletons */}
      {loading && (
        <div className="space-y-2 rounded-2xl border border-white/[0.04] bg-[#111116] p-3">
          {Array.from({ length: 8 }).map((_, i) => (
            <div key={i} className="flex items-center gap-3 p-2 animate-pulse">
              <div className="h-11 w-11 rounded-lg bg-zinc-800" />
              <div className="flex-1 space-y-2">
                <div className="h-3.5 w-2/5 rounded bg-zinc-800" />
                <div className="h-2.5 w-1/4 rounded bg-zinc-800/70" />
              </div>
              <div className="h-3 w-10 rounded bg-zinc-800/60" />
            </div>
          ))}
        </div>
      )}

      {/* Results List */}
      {!loading && isOnline && !error && tracks.length > 0 && (
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold text-white">
              {activeQuery ? `Results for "${activeQuery}"` : `Trending in ${genre}`}
            </h2>
            <button
              type="button"
              onClick={() => void playTracksList(tracks, 0, false)}
              className="flex h-9 items-center gap-1.5 rounded-full bg-[#1ed760] px-4 text-xs font-bold text-black"
            >
              <Play className="h-3.5 w-3.5 fill-black" />
              Play all
            </button>
          </div>

          <div className="space-y-0.5 rounded-2xl border border-white/[0.04] bg-[#111116] p-1.5">
            {tracks.map((track, idx) => (
              <TrackRow
                key={track.id}
                track={track}
                index={idx}
                contextTracks={tracks}
                showSourceBadge
              />
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
