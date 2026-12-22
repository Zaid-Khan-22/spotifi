import React from 'react';
import { Heart, Music2, Play } from 'lucide-react';
import type { Playlist } from '../types/music';
import { useSpotizy } from '../context/SpotizyContext';
import { CoverArt } from './CoverArt';

interface PlaylistCardProps {
  playlist: Playlist;
  isLikedCard?: boolean;
}

export const PlaylistCard: React.FC<PlaylistCardProps> = ({ playlist, isLikedCard = false }) => {
  const { navigate, trackMap, playTracksList } = useSpotizy();

  const tracks = playlist.trackIds
    .map((id) => trackMap.get(id))
    .filter((t): t is NonNullable<typeof t> => Boolean(t));

  const coverTrack = tracks[0];

  const handlePlay = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (tracks.length > 0) {
      void playTracksList(tracks, 0, false);
    }
  };

  return (
    <div
      role="button"
      tabIndex={0}
      onClick={() =>
        isLikedCard
          ? navigate({ page: 'library', filter: 'liked' })
          : navigate({ page: 'playlist', playlistId: playlist.id })
      }
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          if (isLikedCard) navigate({ page: 'library', filter: 'liked' });
          else navigate({ page: 'playlist', playlistId: playlist.id });
        }
      }}
      className="group relative flex flex-col gap-3 rounded-2xl border border-white/[0.04] bg-[#141419] p-3 transition-all duration-200 hover:bg-[#1c1c24] hover:border-white/[0.09] cursor-pointer text-left"
    >
      <div className="relative aspect-square w-full overflow-hidden rounded-xl bg-zinc-900">
        {isLikedCard ? (
          <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-emerald-500 via-teal-600 to-indigo-900">
            <Heart className="h-12 w-12 fill-white text-white drop-shadow-lg" />
          </div>
        ) : coverTrack ? (
          <CoverArt
            src={playlist.coverUrl || coverTrack.coverUrl}
            title={playlist.name}
            artist={coverTrack.artist}
            className="h-full w-full"
            rounded="rounded-xl"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-zinc-800 to-zinc-900 text-zinc-600">
            <Music2 className="h-12 w-12" />
          </div>
        )}

        {tracks.length > 0 && (
          <button
            type="button"
            onClick={handlePlay}
            aria-label={`Play ${playlist.name}`}
            className="absolute bottom-2.5 right-2.5 flex h-11 w-11 items-center justify-center rounded-full bg-[#1ed760] text-black shadow-xl shadow-black/50 transition-all duration-200 hover:scale-105 hover:bg-[#1fdf64] sm:translate-y-2 sm:opacity-0 sm:group-hover:translate-y-0 sm:group-hover:opacity-100"
          >
            <Play className="h-5 w-5 fill-black translate-x-[1px]" />
          </button>
        )}
      </div>

      <div className="min-w-0 px-0.5">
        <p className="truncate text-sm font-semibold text-zinc-100">{playlist.name}</p>
        <p className="mt-0.5 truncate text-xs text-zinc-400">
          {tracks.length} {tracks.length === 1 ? 'track' : 'tracks'}
        </p>
      </div>
    </div>
  );
};
