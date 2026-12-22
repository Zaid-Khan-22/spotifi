import React, { useMemo, useState } from 'react';
import { Compass, Music2, Search as SearchIcon, X } from 'lucide-react';
import { useSpotizy } from '../context/SpotizyContext';
import { TrackRow } from '../components/TrackRow';
import { PlaylistCard } from '../components/PlaylistCard';

export const Search: React.FC = () => {
  const { tracks, playlists, navigate } = useSpotizy();
  const [query, setQuery] = useState('');

  const q = query.trim().toLowerCase();

  const matchingTracks = useMemo(() => {
    if (!q) return tracks;
    return tracks.filter(
      (t) =>
        t.title.toLowerCase().includes(q) ||
        t.artist.toLowerCase().includes(q) ||
        (t.album && t.album.toLowerCase().includes(q))
    );
  }, [tracks, q]);

  const matchingPlaylists = useMemo(() => {
    if (!q) return playlists;
    return playlists.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        (p.description && p.description.toLowerCase().includes(q))
    );
  }, [playlists, q]);

  return (
    <div className="space-y-6 pb-8 animate-fade-in">
      <div className="space-y-4">
        <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white">Search</h1>

        <div className="relative">
          <SearchIcon className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-zinc-400" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search songs, artists, albums, or playlists..."
            autoFocus
            className="h-12 w-full rounded-full border border-white/10 bg-[#181820] pl-12 pr-12 text-sm text-white placeholder-zinc-500 outline-none transition-colors focus:border-[#1ed760] focus:bg-[#1e1e28]"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              aria-label="Clear search"
              className="absolute right-2 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full text-zinc-400 hover:bg-white/10 hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>
      </div>

      {/* Results */}
      {matchingTracks.length === 0 && matchingPlaylists.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-white/10 bg-[#111116] px-6 py-14 text-center">
          <Music2 className="h-10 w-10 text-zinc-600 mb-3" />
          <p className="text-base font-semibold text-zinc-200">No local matches for &ldquo;{query}&rdquo;</p>
          <p className="mt-1 text-sm text-zinc-500">
            Try searching indie tracks online in Discover (requires internet).
          </p>
          <button
            type="button"
            onClick={() => navigate({ page: 'discover' })}
            className="mt-5 flex h-10 items-center gap-2 rounded-full bg-[#1ed760] px-5 text-sm font-bold text-black hover:bg-[#1fdf64]"
          >
            <Compass className="h-4 w-4" />
            Open Discover
          </button>
        </div>
      ) : (
        <>
          {matchingPlaylists.length > 0 && q && (
            <section className="space-y-3">
              <h2 className="text-lg font-bold text-white">Playlists</h2>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
                {matchingPlaylists.map((pl) => (
                  <PlaylistCard key={pl.id} playlist={pl} />
                ))}
              </div>
            </section>
          )}

          <section className="space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-white">
                {q ? `Songs (${matchingTracks.length})` : 'Browse Your Library'}
              </h2>
            </div>
            <div className="space-y-0.5 rounded-2xl border border-white/[0.04] bg-[#111116] p-1.5">
              {matchingTracks.map((track, idx) => (
                <TrackRow
                  key={track.id}
                  track={track}
                  index={idx}
                  contextTracks={matchingTracks}
                  showSourceBadge
                />
              ))}
            </div>
          </section>
        </>
      )}
    </div>
  );
};
