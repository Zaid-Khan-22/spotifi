import React from 'react';
import {
  FolderPlus,
  Heart,
  Play,
  Plus,
  Settings,
  Shuffle,
  Sparkles,
  WifiOff,
} from 'lucide-react';
import { useSpotizy } from '../context/SpotizyContext';
import { useOnlineStatus } from '../hooks/useOnlineStatus';
import { getGreeting } from '../utils/formatTime';
import { CoverArt } from '../components/CoverArt';
import { TrackRow } from '../components/TrackRow';
import { PlaylistCard } from '../components/PlaylistCard';

export const Home: React.FC = () => {
  const {
    tracks,
    playlists,
    likedTrackIds,
    history,
    trackMap,
    openFilePicker,
    playTrack,
    playTracksList,
    navigate,
    setCreatePlaylistModalOpen,
  } = useSpotizy();

  const isOnline = useOnlineStatus();
  const likedTracks = likedTrackIds
    .map((id) => trackMap.get(id))
    .filter((t): t is NonNullable<typeof t> => Boolean(t));

  const recentTracks = history
    .map((h) => trackMap.get(h.trackId))
    .filter((t): t is NonNullable<typeof t> => Boolean(t))
    .slice(0, 10);

  const starterTracks = tracks.filter((t) => t.sourceType === 'starter');
  const localTracks = tracks.filter((t) => t.sourceType === 'local');

  return (
    <div className="space-y-8 pb-8 animate-fade-in">
      {/* Header */}
      <div className="flex items-center justify-between gap-4">
        <div>
          <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-widest text-emerald-400">
            <Sparkles className="h-3.5 w-3.5" />
            Zero-cost • Ad-free • Local-first
          </p>
          <h1 className="mt-1 text-2xl sm:text-3xl font-extrabold tracking-tight text-white">
            {getGreeting()}
          </h1>
        </div>

        <div className="flex items-center gap-2">
          {!isOnline && (
            <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-500/30 bg-amber-500/10 px-3 py-1.5 text-xs font-semibold text-amber-300">
              <WifiOff className="h-3.5 w-3.5" />
              Offline
            </span>
          )}
          <button
            type="button"
            onClick={() => navigate({ page: 'settings' })}
            aria-label="Settings"
            className="flex md:hidden h-11 w-11 items-center justify-center rounded-full bg-white/[0.07] text-zinc-200 hover:bg-white/[0.12]"
          >
            <Settings className="h-5 w-5" />
          </button>
        </div>
      </div>

      {/* Quick Access Grid */}
      <section className="grid grid-cols-2 gap-2.5 sm:gap-3 lg:grid-cols-3">
        {/* Liked Songs tile */}
        <button
          type="button"
          onClick={() => navigate({ page: 'library', filter: 'liked' })}
          className="group flex h-16 items-center gap-3 overflow-hidden rounded-xl border border-white/[0.05] bg-white/[0.06] pr-3 text-left transition-colors hover:bg-white/[0.11]"
        >
          <div className="flex h-16 w-16 shrink-0 items-center justify-center bg-gradient-to-br from-emerald-500 via-teal-600 to-indigo-800">
            <Heart className="h-6 w-6 fill-white text-white" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-bold text-white">Liked Songs</p>
            <p className="truncate text-xs text-zinc-400">{likedTracks.length} saved</p>
          </div>
        </button>

        {/* Add MP3s tile */}
        <button
          type="button"
          onClick={openFilePicker}
          className="group flex h-16 items-center gap-3 overflow-hidden rounded-xl border border-[#1ed760]/25 bg-[#1ed760]/10 pr-3 text-left transition-colors hover:bg-[#1ed760]/20"
        >
          <div className="flex h-16 w-16 shrink-0 items-center justify-center bg-[#1ed760] text-black">
            <FolderPlus className="h-6 w-6" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-bold text-white">Add MP3s</p>
            <p className="truncate text-xs text-emerald-300/90">MP3, FLAC, WAV</p>
          </div>
        </button>

        {/* Recent Playlists */}
        {playlists.slice(0, 4).map((pl) => {
          const firstTrack = pl.trackIds.map((id) => trackMap.get(id)).find(Boolean);
          return (
            <button
              key={pl.id}
              type="button"
              onClick={() => navigate({ page: 'playlist', playlistId: pl.id })}
              className="group flex h-16 items-center gap-3 overflow-hidden rounded-xl border border-white/[0.05] bg-white/[0.06] pr-3 text-left transition-colors hover:bg-white/[0.11]"
            >
              <CoverArt
                src={pl.coverUrl || firstTrack?.coverUrl}
                title={pl.name}
                artist={firstTrack?.artist}
                className="h-16 w-16"
                rounded="rounded-none"
              />
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-bold text-white">{pl.name}</p>
                <p className="truncate text-xs text-zinc-400">{pl.trackIds.length} tracks</p>
              </div>
            </button>
          );
        })}

        {/* If few playlists, fill quick slot with Shuffle All */}
        {playlists.length < 4 && tracks.length > 0 && (
          <button
            type="button"
            onClick={() => void playTracksList(tracks, 0, true)}
            className="flex h-16 items-center gap-3 overflow-hidden rounded-xl border border-white/[0.05] bg-white/[0.06] pr-3 text-left transition-colors hover:bg-white/[0.11]"
          >
            <div className="flex h-16 w-16 shrink-0 items-center justify-center bg-gradient-to-br from-violet-600 to-fuchsia-800 text-white">
              <Shuffle className="h-6 w-6" />
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-bold text-white">Shuffle All</p>
              <p className="truncate text-xs text-zinc-400">{tracks.length} tracks</p>
            </div>
          </button>
        )}
      </section>

      {/* Recently Played horizontal row */}
      {recentTracks.length > 0 && (
        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-lg sm:text-xl font-bold text-white">Recently Played</h2>
            <button
              type="button"
              onClick={() => navigate({ page: 'library', filter: 'all' })}
              className="text-xs font-semibold text-zinc-400 hover:text-white"
            >
              See library
            </button>
          </div>
          <div className="flex gap-3.5 overflow-x-auto pb-2 no-scrollbar">
            {recentTracks.map((track) => (
              <button
                key={track.id}
                type="button"
                onClick={() => void playTrack(track, recentTracks)}
                className="group flex w-36 shrink-0 flex-col gap-2.5 rounded-2xl border border-white/[0.04] bg-[#141419] p-2.5 text-left transition-all hover:bg-[#1d1d26] sm:w-40"
              >
                <div className="relative aspect-square w-full overflow-hidden rounded-xl">
                  <CoverArt
                    src={track.coverUrl}
                    title={track.title}
                    artist={track.artist}
                    className="h-full w-full"
                    rounded="rounded-xl"
                  />
                  <div className="absolute bottom-2 right-2 flex h-9 w-9 items-center justify-center rounded-full bg-[#1ed760] text-black shadow-lg opacity-0 translate-y-1 transition-all group-hover:opacity-100 group-hover:translate-y-0">
                    <Play className="h-4 w-4 fill-black translate-x-[1px]" />
                  </div>
                </div>
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-zinc-100">{track.title}</p>
                  <p className="truncate text-xs text-zinc-400">{track.artist}</p>
                </div>
              </button>
            ))}
          </div>
        </section>
      )}

      {/* Local Imports CTA Banner when user hasn't imported files yet */}
      {localTracks.length === 0 && (
        <section className="relative overflow-hidden rounded-2xl border border-emerald-500/20 bg-gradient-to-r from-[#0e2619] via-[#121619] to-[#12121a] p-5 sm:p-6">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="max-w-lg">
              <h2 className="text-lg font-bold text-white">Bring your own MP3 &amp; FLAC library</h2>
              <p className="mt-1 text-sm text-zinc-400">
                Files stay 100% on your device inside IndexedDB with automatic ID3 tag &amp; cover
                art extraction. Works completely offline with zero limits.
              </p>
            </div>
            <div className="flex shrink-0 items-center gap-2.5">
              <button
                type="button"
                onClick={openFilePicker}
                className="flex h-11 items-center gap-2 rounded-full bg-[#1ed760] px-5 text-sm font-bold text-black shadow-lg shadow-[#1ed760]/20 hover:bg-[#1fdf64]"
              >
                <FolderPlus className="h-4 w-4" />
                Add Music
              </button>
              <button
                type="button"
                onClick={() => navigate({ page: 'discover' })}
                className="flex h-11 items-center gap-2 rounded-full border border-white/15 bg-white/[0.06] px-5 text-sm font-semibold text-white hover:bg-white/[0.12]"
              >
                Discover
              </button>
            </div>
          </div>
        </section>
      )}

      {/* Starter / All Tracks Quick List */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-lg sm:text-xl font-bold text-white">
              {localTracks.length > 0 ? 'Your Tracks' : 'Starter Sessions (Offline Ready)'}
            </h2>
            <p className="text-xs text-zinc-400">
              {localTracks.length > 0
                ? `${localTracks.length} local & ${starterTracks.length} starter tracks ready to play`
                : 'Preloaded ambient & lo-fi tracks so Spotifi plays immediately on first open'}
            </p>
          </div>
          <button
            type="button"
            onClick={() => void playTracksList(localTracks.length > 0 ? tracks : starterTracks, 0, false)}
            className="flex h-9 items-center gap-1.5 rounded-full bg-white/[0.08] px-4 text-xs font-semibold text-white hover:bg-white/[0.14]"
          >
            <Play className="h-3.5 w-3.5 fill-white" />
            Play all
          </button>
        </div>

        <div className="space-y-0.5 rounded-2xl border border-white/[0.04] bg-[#111116] p-1.5">
          {(localTracks.length > 0 ? tracks.slice(0, 8) : starterTracks).map((track, idx, arr) => (
            <TrackRow
              key={track.id}
              track={track}
              index={idx}
              contextTracks={arr}
              showSourceBadge={localTracks.length > 0}
            />
          ))}
        </div>
      </section>

      {/* Playlists Shelf */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-lg sm:text-xl font-bold text-white">Your Playlists</h2>
          <button
            type="button"
            onClick={() => setCreatePlaylistModalOpen(true)}
            className="flex h-9 items-center gap-1.5 rounded-full bg-white/[0.08] px-3.5 text-xs font-semibold text-white hover:bg-white/[0.14]"
          >
            <Plus className="h-3.5 w-3.5" />
            New playlist
          </button>
        </div>
        {playlists.length > 0 ? (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
            {playlists.map((pl) => (
              <PlaylistCard key={pl.id} playlist={pl} />
            ))}
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-white/10 bg-[#111116] px-6 py-10 text-center">
            <p className="text-sm font-semibold text-zinc-200">No custom playlists yet</p>
            <p className="mt-1 text-xs text-zinc-500">
              Mix local MP3s, starter tracks, and Audius streams into one unified playlist.
            </p>
            <button
              type="button"
              onClick={() => setCreatePlaylistModalOpen(true)}
              className="mt-4 flex h-10 items-center gap-2 rounded-full bg-white px-5 text-xs font-bold text-black hover:bg-zinc-200"
            >
              <Plus className="h-4 w-4" />
              Create Playlist
            </button>
          </div>
        )}
      </section>
    </div>
  );
};
