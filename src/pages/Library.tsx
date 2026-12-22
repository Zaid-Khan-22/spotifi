import React, { useMemo, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  FolderPlus,
  HardDrive,
  Heart,
  LayoutGrid,
  List,
  Music2,
  Play,
  Plus,
  Settings,
  Shuffle,
} from 'lucide-react';
import { useSpotizy } from '../context/SpotizyContext';
import { formatBytes } from '../utils/formatTime';
import { TrackRow } from '../components/TrackRow';
import { PlaylistCard } from '../components/PlaylistCard';

type FilterKey = 'all' | 'playlists' | 'local' | 'liked';

export const Library: React.FC<{ initialFilter?: FilterKey }> = ({ initialFilter = 'all' }) => {
  const {
    tracks,
    trackMap,
    playlists,
    likedTrackIds,
    storageStats,
    openFilePicker,
    setCreatePlaylistModalOpen,
    playTracksList,
    reorderPlaylists,
    navigate,
  } = useSpotizy();

  const [filter, setFilter] = useState<FilterKey>(initialFilter);
  const [viewMode, setViewMode] = useState<'list' | 'grid'>('list');

  const localTracks = useMemo(() => tracks.filter((t) => t.sourceType === 'local'), [tracks]);
  const likedTracks = useMemo(
    () =>
      likedTrackIds
        .map((id) => trackMap.get(id))
        .filter((t): t is NonNullable<typeof t> => Boolean(t)),
    [likedTrackIds, trackMap]
  );

  const visibleTracks =
    filter === 'local' ? localTracks : filter === 'liked' ? likedTracks : tracks;

  const chips: { key: FilterKey; label: string; count: number }[] = [
    { key: 'all', label: 'All', count: tracks.length },
    { key: 'playlists', label: 'Playlists', count: playlists.length },
    { key: 'local', label: 'Local Files', count: localTracks.length },
    { key: 'liked', label: 'Liked', count: likedTracks.length },
  ];

  const storagePct =
    storageStats.quotaBytes && storageStats.quotaBytes > 0
      ? Math.min(100, Math.max(2, (storageStats.totalBytes / storageStats.quotaBytes) * 100))
      : 0;

  return (
    <div className="space-y-6 pb-8 animate-fade-in">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white">Library</h1>
          <p className="mt-0.5 text-xs text-zinc-400">
            {tracks.length} tracks • {playlists.length} playlists • {formatBytes(storageStats.totalBytes)} offline
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={openFilePicker}
            className="flex h-10 items-center gap-2 rounded-full bg-[#1ed760] px-4 text-xs sm:text-sm font-bold text-black hover:bg-[#1fdf64]"
          >
            <FolderPlus className="h-4 w-4" />
            Add Music
          </button>
          <button
            type="button"
            onClick={() => setCreatePlaylistModalOpen(true)}
            aria-label="Create playlist"
            className="flex h-10 w-10 items-center justify-center rounded-full border border-white/10 bg-white/[0.06] text-white hover:bg-white/[0.12]"
          >
            <Plus className="h-5 w-5" />
          </button>
          <button
            type="button"
            onClick={() => navigate({ page: 'settings' })}
            aria-label="Settings and storage"
            className="flex md:hidden h-10 w-10 items-center justify-center rounded-full border border-white/10 bg-white/[0.06] text-zinc-200 hover:bg-white/[0.12]"
          >
            <Settings className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Filter Chips & View Toggle */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex gap-2 overflow-x-auto pb-1 no-scrollbar">
          {chips.map((chip) => {
            const active = filter === chip.key;
            return (
              <button
                key={chip.key}
                type="button"
                onClick={() => setFilter(chip.key)}
                className={`flex h-9 shrink-0 items-center gap-1.5 rounded-full px-4 text-xs font-semibold transition-all ${
                  active
                    ? 'bg-white text-black shadow'
                    : 'bg-white/[0.07] text-zinc-300 hover:bg-white/[0.13]'
                }`}
              >
                <span>{chip.label}</span>
                <span className={active ? 'text-zinc-600' : 'text-zinc-500'}>{chip.count}</span>
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-1 rounded-full bg-white/[0.06] p-1">
          <button
            type="button"
            onClick={() => setViewMode('list')}
            aria-label="List view"
            className={`flex h-8 w-8 items-center justify-center rounded-full transition-colors ${
              viewMode === 'list' ? 'bg-white/15 text-white' : 'text-zinc-400 hover:text-white'
            }`}
          >
            <List className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => setViewMode('grid')}
            aria-label="Grid view"
            className={`flex h-8 w-8 items-center justify-center rounded-full transition-colors ${
              viewMode === 'grid' ? 'bg-white/15 text-white' : 'text-zinc-400 hover:text-white'
            }`}
          >
            <LayoutGrid className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Storage Indicator */}
      <button
        type="button"
        onClick={() => navigate({ page: 'settings' })}
        className="flex w-full items-center gap-3.5 rounded-2xl border border-white/[0.06] bg-[#131318] p-3.5 text-left transition-colors hover:bg-[#191921]"
      >
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-400">
          <HardDrive className="h-5 w-5" />
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex items-center justify-between text-xs">
            <span className="font-semibold text-zinc-200">
              Device Storage ({storageStats.localTrackCount} local files)
            </span>
            <span className="tabular-nums text-zinc-400">
              {formatBytes(storageStats.totalBytes)}
              {storageStats.quotaBytes ? ` / ${formatBytes(storageStats.quotaBytes)}` : ''}
            </span>
          </div>
          <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-white/10">
            <div
              className="h-full rounded-full bg-[#1ed760] transition-all"
              style={{ width: `${storageStats.totalBytes > 0 ? Math.max(3, storagePct) : 0}%` }}
            />
          </div>
        </div>
      </button>

      {/* Content */}
      {filter === 'playlists' ? (
        playlists.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-white/10 bg-[#111116] px-6 py-14 text-center">
            <Music2 className="h-10 w-10 text-zinc-600 mb-3" />
            <p className="text-base font-semibold text-zinc-200">No playlists yet</p>
            <p className="mt-1 text-xs text-zinc-500">
              Group your favorite tracks from any source into custom playlists.
            </p>
            <button
              type="button"
              onClick={() => setCreatePlaylistModalOpen(true)}
              className="mt-4 flex h-10 items-center gap-2 rounded-full bg-[#1ed760] px-5 text-sm font-bold text-black"
            >
              <Plus className="h-4 w-4" />
              Create Playlist
            </button>
          </div>
        ) : viewMode === 'grid' ? (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
            {playlists.map((pl) => (
              <PlaylistCard key={pl.id} playlist={pl} />
            ))}
          </div>
        ) : (
          <div className="space-y-1.5 rounded-2xl border border-white/[0.04] bg-[#111116] p-2">
            {playlists.map((pl, idx) => (
              <div
                key={pl.id}
                className="flex items-center gap-3 rounded-xl px-2.5 py-2 hover:bg-white/[0.05]"
              >
                <button
                  type="button"
                  onClick={() => navigate({ page: 'playlist', playlistId: pl.id })}
                  className="flex min-w-0 flex-1 items-center gap-3 text-left"
                >
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-lg bg-zinc-800 text-zinc-400">
                    <Music2 className="h-5 w-5" />
                  </div>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-white">{pl.name}</p>
                    <p className="truncate text-xs text-zinc-400">
                      {pl.trackIds.length} tracks
                      {pl.description ? ` • ${pl.description}` : ''}
                    </p>
                  </div>
                </button>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    disabled={idx === 0}
                    onClick={() => void reorderPlaylists(idx, idx - 1)}
                    aria-label="Move playlist up"
                    className="flex h-9 w-9 items-center justify-center rounded-lg text-zinc-500 hover:bg-white/10 hover:text-white disabled:opacity-25"
                  >
                    <ArrowUp className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    disabled={idx === playlists.length - 1}
                    onClick={() => void reorderPlaylists(idx, idx + 1)}
                    aria-label="Move playlist down"
                    className="flex h-9 w-9 items-center justify-center rounded-lg text-zinc-500 hover:bg-white/10 hover:text-white disabled:opacity-25"
                  >
                    <ArrowDown className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )
      ) : (
        <div className="space-y-4">
          {visibleTracks.length > 0 && (
            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={() => void playTracksList(visibleTracks, 0, false)}
                className="flex h-10 items-center gap-2 rounded-full bg-[#1ed760] px-5 text-sm font-bold text-black hover:bg-[#1fdf64]"
              >
                <Play className="h-4 w-4 fill-black" />
                Play All
              </button>
              <button
                type="button"
                onClick={() => void playTracksList(visibleTracks, 0, true)}
                className="flex h-10 items-center gap-2 rounded-full border border-white/10 bg-white/[0.06] px-5 text-sm font-semibold text-white hover:bg-white/[0.12]"
              >
                <Shuffle className="h-4 w-4" />
                Shuffle
              </button>
            </div>
          )}

          {visibleTracks.length === 0 ? (
            <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-white/10 bg-[#111116] px-6 py-14 text-center">
              {filter === 'liked' ? (
                <>
                  <Heart className="h-10 w-10 text-zinc-600 mb-3" />
                  <p className="text-base font-semibold text-zinc-200">No liked songs yet</p>
                  <p className="mt-1 text-xs text-zinc-500">
                    Tap the heart icon on any song to save it here.
                  </p>
                </>
              ) : (
                <>
                  <FolderPlus className="h-10 w-10 text-zinc-600 mb-3" />
                  <p className="text-base font-semibold text-zinc-200">No local audio files imported</p>
                  <p className="mt-1 text-xs text-zinc-500">
                    Add MP3, FLAC, M4A, WAV, or OGG files — drag &amp; drop works too.
                  </p>
                  <button
                    type="button"
                    onClick={openFilePicker}
                    className="mt-4 flex h-10 items-center gap-2 rounded-full bg-[#1ed760] px-5 text-sm font-bold text-black"
                  >
                    <FolderPlus className="h-4 w-4" />
                    Import Audio Files
                  </button>
                </>
              )}
            </div>
          ) : viewMode === 'grid' ? (
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
              {visibleTracks.map((track, idx) => (
                <button
                  key={track.id}
                  type="button"
                  onClick={() => void playTracksList(visibleTracks, idx, false)}
                  className="group flex flex-col gap-2.5 rounded-2xl border border-white/[0.04] bg-[#141419] p-3 text-left transition-all hover:bg-[#1d1d26]"
                >
                  <div className="relative aspect-square w-full overflow-hidden rounded-xl bg-zinc-900">
                    <img
                      src={track.coverUrl || './icons/icon.svg'}
                      alt={track.title}
                      className="h-full w-full object-cover"
                      loading="lazy"
                    />
                    <div className="absolute bottom-2 right-2 flex h-10 w-10 items-center justify-center rounded-full bg-[#1ed760] text-black shadow-lg opacity-0 translate-y-1 transition-all group-hover:opacity-100 group-hover:translate-y-0">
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
          ) : (
            <div className="space-y-0.5 rounded-2xl border border-white/[0.04] bg-[#111116] p-1.5">
              {visibleTracks.map((track, idx) => (
                <TrackRow
                  key={track.id}
                  track={track}
                  index={idx}
                  contextTracks={visibleTracks}
                  showSourceBadge
                />
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
