import React from 'react';
import {
  ArrowLeft,
  Edit3,
  Music2,
  Play,
  Repeat,
  Shuffle,
  Trash2,
} from 'lucide-react';
import { useSpotizy } from '../context/SpotizyContext';
import { formatDurationSummary } from '../utils/formatTime';
import { CoverArt } from '../components/CoverArt';
import { TrackRow } from '../components/TrackRow';

export const PlaylistDetail: React.FC<{ playlistId: string }> = ({ playlistId }) => {
  const {
    player,
    playlists,
    trackMap,
    navigate,
    playTracksList,
    loopPlaylist,
    setEditingPlaylist,
    deletePlaylist,
    removeTrackFromPlaylist,
    moveTrackInPlaylist,
  } = useSpotizy();

  const playlist = playlists.find((p) => p.id === playlistId);

  if (!playlist) {
    return (
      <div className="flex flex-col items-center justify-center py-20 text-center">
        <Music2 className="h-12 w-12 text-zinc-600 mb-3" />
        <h2 className="text-lg font-bold text-white">Playlist not found</h2>
        <button
          type="button"
          onClick={() => navigate({ page: 'library', filter: 'playlists' })}
          className="mt-4 rounded-full bg-white px-5 py-2 text-sm font-bold text-black"
        >
          Back to Library
        </button>
      </div>
    );
  }

  const tracks = playlist.trackIds
    .map((id) => trackMap.get(id))
    .filter((t): t is NonNullable<typeof t> => Boolean(t));

  const isLoopingThisPlaylist =
    tracks.length > 0 &&
    player.repeatMode === 'all' &&
    player.queue.length === tracks.length &&
    tracks.every((t) => player.queue.includes(t.id));

  const totalDuration = tracks.reduce((acc, t) => acc + (t.duration || 0), 0);
  const coverTrack = tracks[0];

  const handleDelete = () => {
    if (window.confirm(`Delete playlist "${playlist.name}"? Your audio files will NOT be deleted.`)) {
      void deletePlaylist(playlist.id);
    }
  };

  return (
    <div className="space-y-6 pb-8 animate-fade-in">
      <button
        type="button"
        onClick={() => navigate({ page: 'library', filter: 'playlists' })}
        className="inline-flex h-9 items-center gap-1.5 rounded-full bg-white/[0.06] px-3.5 text-xs font-semibold text-zinc-300 hover:bg-white/[0.12] hover:text-white"
      >
        <ArrowLeft className="h-4 w-4" />
        Back
      </button>

      {/* Hero Header */}
      <div className="flex flex-col gap-5 sm:flex-row sm:items-end">
        <div className="h-44 w-44 shrink-0 overflow-hidden rounded-2xl bg-zinc-900 shadow-2xl shadow-black/50 sm:h-48 sm:w-48">
          {coverTrack ? (
            <CoverArt
              src={playlist.coverUrl || coverTrack.coverUrl}
              title={playlist.name}
              artist={coverTrack.artist}
              className="h-full w-full"
              rounded="rounded-2xl"
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-zinc-800 to-zinc-900 text-zinc-600">
              <Music2 className="h-16 w-16" />
            </div>
          )}
        </div>

        <div className="min-w-0 flex-1 space-y-2">
          <p className="text-xs font-bold uppercase tracking-widest text-emerald-400">Playlist</p>
          <h1 className="truncate text-3xl sm:text-4xl font-extrabold tracking-tight text-white">
            {playlist.name}
          </h1>
          {playlist.description && (
            <p className="text-sm text-zinc-400 max-w-2xl">{playlist.description}</p>
          )}
          <p className="text-xs font-medium text-zinc-400">
            {tracks.length} {tracks.length === 1 ? 'track' : 'tracks'}
            {totalDuration > 0 ? ` • ${formatDurationSummary(totalDuration)}` : ''}
          </p>
        </div>
      </div>

      {/* Actions */}
      <div className="flex flex-wrap items-center gap-2.5">
        <button
          type="button"
          disabled={tracks.length === 0}
          onClick={() => void playTracksList(tracks, 0, false)}
          className="flex h-11 items-center gap-2 rounded-full bg-[#1ed760] px-6 text-sm font-bold text-black shadow-lg shadow-[#1ed760]/20 hover:bg-[#1fdf64] disabled:opacity-40"
        >
          <Play className="h-4 w-4 fill-black" />
          Play
        </button>

        <button
          type="button"
          disabled={tracks.length === 0}
          onClick={() => void playTracksList(tracks, 0, true)}
          className="flex h-11 items-center gap-2 rounded-full border border-white/10 bg-white/[0.06] px-5 text-sm font-semibold text-white hover:bg-white/[0.12] disabled:opacity-40"
        >
          <Shuffle className="h-4 w-4" />
          Shuffle
        </button>

        <button
          type="button"
          disabled={tracks.length === 0}
          onClick={() => void loopPlaylist(tracks)}
          className={`flex h-11 items-center gap-2 rounded-full border px-5 text-sm font-semibold transition-all disabled:opacity-40 ${
            isLoopingThisPlaylist
              ? 'border-[#1ed760]/50 bg-[#1ed760]/15 text-[#1ed760]'
              : 'border-white/10 bg-white/[0.06] text-white hover:bg-white/[0.12]'
          }`}
        >
          <Repeat className="h-4 w-4" />
          {isLoopingThisPlaylist ? 'Looping' : 'Loop Playlist'}
        </button>

        <button
          type="button"
          onClick={() => setEditingPlaylist(playlist)}
          className="flex h-11 items-center gap-2 rounded-full border border-white/10 bg-white/[0.06] px-4 text-sm font-semibold text-zinc-200 hover:bg-white/[0.12]"
        >
          <Edit3 className="h-4 w-4" />
          Edit
        </button>

        <button
          type="button"
          onClick={handleDelete}
          aria-label="Delete playlist"
          className="flex h-11 w-11 items-center justify-center rounded-full border border-white/10 bg-white/[0.05] text-zinc-400 hover:border-rose-500/30 hover:bg-rose-500/15 hover:text-rose-400"
        >
          <Trash2 className="h-4 w-4" />
        </button>
      </div>

      {/* Tracks List */}
      {tracks.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-white/10 bg-[#111116] px-6 py-14 text-center">
          <Music2 className="h-10 w-10 text-zinc-600 mb-3" />
          <p className="text-base font-semibold text-zinc-200">This playlist is empty</p>
          <p className="mt-1 text-xs text-zinc-500">
            Use the three-dots menu on any track in Library or Discover to add it here.
          </p>
        </div>
      ) : (
        <div className="space-y-0.5 rounded-2xl border border-white/[0.04] bg-[#111116] p-1.5">
          {tracks.map((track, idx) => (
            <TrackRow
              key={track.id}
              track={track}
              index={idx}
              contextTracks={tracks}
              showSourceBadge
              onRemoveFromPlaylist={() => void removeTrackFromPlaylist(playlist.id, track.id)}
              onMoveUp={idx > 0 ? () => void moveTrackInPlaylist(playlist.id, idx, idx - 1) : undefined}
              onMoveDown={
                idx < tracks.length - 1
                  ? () => void moveTrackInPlaylist(playlist.id, idx, idx + 1)
                  : undefined
              }
            />
          ))}
        </div>
      )}
    </div>
  );
};
