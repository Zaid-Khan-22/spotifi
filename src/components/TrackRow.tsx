import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Heart,
  ListEnd,
  ListPlus,
  MoreVertical,
  Pause,
  Play,
  Repeat1,
  SkipForward,
  Trash2,
} from 'lucide-react';
import type { Track } from '../types/music';
import { formatTime } from '../utils/formatTime';
import { useSpotizy } from '../context/SpotizyContext';
import { CoverArt } from './CoverArt';

interface TrackRowProps {
  track: Track;
  index?: number;
  contextTracks?: Track[];
  showSourceBadge?: boolean;
  showAlbum?: boolean;
  onRemoveFromPlaylist?: () => void;
  onMoveUp?: () => void;
  onMoveDown?: () => void;
  compact?: boolean;
}

export const TrackRow: React.FC<TrackRowProps> = ({
  track,
  index,
  contextTracks,
  showSourceBadge = false,
  showAlbum = true,
  onRemoveFromPlaylist,
  onMoveUp,
  onMoveDown,
  compact = false,
}) => {
  const {
    player,
    currentTrack,
    playTrack,
    togglePlay,
    isLiked,
    toggleLike,
    playNextInQueue,
    addToQueue,
    toggleLoopTrack,
    setPlaylistPickerTrack,
    deleteLocalTrack,
  } = useSpotizy();

  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement | null>(null);

  const isActive = currentTrack?.id === track.id;
  const isPlaying = isActive && player.isPlaying;
  const isLoopingThis = isActive && player.repeatMode === 'one';
  const liked = isLiked(track.id);

  useEffect(() => {
    if (!menuOpen) return;
    const handleOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, [menuOpen]);

  const handleRowClick = () => {
    if (isActive) {
      void togglePlay();
    } else {
      void playTrack(track, contextTracks);
    }
  };

  const sourceLabel =
    track.sourceType === 'local'
      ? 'LOCAL'
      : track.sourceType === 'audius'
      ? 'STREAM'
      : 'STARTER';

  const sourceClass =
    track.sourceType === 'local'
      ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/25'
      : track.sourceType === 'audius'
      ? 'bg-violet-500/15 text-violet-300 border-violet-500/25'
      : 'bg-sky-500/15 text-sky-300 border-sky-500/25';

  return (
    <div
      className={`group relative flex items-center gap-3 rounded-xl px-2.5 transition-colors duration-150 ${
        compact ? 'py-1.5' : 'py-2'
      } ${
        isActive
          ? 'bg-white/[0.08] hover:bg-white/[0.11]'
          : 'hover:bg-white/[0.05]'
      }`}
    >
      {/* Optional index / hover play button (desktop) */}
      {typeof index === 'number' && (
        <button
          type="button"
          onClick={handleRowClick}
          className="hidden sm:flex h-8 w-7 shrink-0 items-center justify-center text-sm tabular-nums text-zinc-400"
          aria-label={isPlaying ? `Pause ${track.title}` : `Play ${track.title}`}
        >
          {isPlaying ? (
            <div className="flex h-3.5 items-end gap-[2px]">
              <span className="eq-bar-1 w-[3px] rounded-full bg-[#1ed760]" />
              <span className="eq-bar-2 w-[3px] rounded-full bg-[#1ed760]" />
              <span className="eq-bar-3 w-[3px] rounded-full bg-[#1ed760]" />
            </div>
          ) : (
            <>
              <span className={`group-hover:hidden ${isActive ? 'text-[#1ed760] font-semibold' : ''}`}>
                {index + 1}
              </span>
              {isActive ? (
                <Play className="hidden h-4 w-4 fill-[#1ed760] text-[#1ed760] group-hover:block" />
              ) : (
                <Play className="hidden h-4 w-4 fill-white text-white group-hover:block" />
              )}
            </>
          )}
        </button>
      )}

      {/* Main clickable area */}
      <button
        type="button"
        onClick={handleRowClick}
        className="flex min-w-0 flex-1 items-center gap-3 text-left"
      >
        <div className="relative shrink-0">
          <CoverArt
            src={track.coverUrl}
            title={track.title}
            artist={track.artist}
            className={compact ? 'h-10 w-10' : 'h-11 w-11'}
            rounded="rounded-lg"
          />
          {isPlaying && (
            <div className="absolute inset-0 flex items-center justify-center rounded-lg bg-black/50 sm:hidden">
              <div className="flex h-3.5 items-end gap-[2px]">
                <span className="eq-bar-1 w-[3px] rounded-full bg-[#1ed760]" />
                <span className="eq-bar-2 w-[3px] rounded-full bg-[#1ed760]" />
                <span className="eq-bar-3 w-[3px] rounded-full bg-[#1ed760]" />
              </div>
            </div>
          )}
          {!isPlaying && (
            <div className="absolute inset-0 hidden items-center justify-center rounded-lg bg-black/50 sm:group-hover:flex">
              {isPlaying ? (
                <Pause className="h-4 w-4 fill-white text-white" />
              ) : (
                <Play className="h-4 w-4 fill-white text-white translate-x-[1px]" />
              )}
            </div>
          )}
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <span
              className={`truncate text-[15px] font-medium leading-tight ${
                isActive ? 'text-[#1ed760]' : 'text-zinc-100'
              }`}
            >
              {track.title}
            </span>
            {showSourceBadge && (
              <span
                className={`hidden md:inline-flex shrink-0 items-center rounded border px-1.5 py-[1px] text-[10px] font-semibold tracking-wider ${sourceClass}`}
              >
                {sourceLabel}
              </span>
            )}
          </div>
          <div className="mt-0.5 flex items-center gap-1.5 text-xs text-zinc-400">
            <span className="truncate">{track.artist}</span>
            {track.sourceType === 'local' && !showSourceBadge && (
              <span className="h-1 w-1 rounded-full bg-emerald-400/70 shrink-0" title="Offline local file" />
            )}
          </div>
        </div>
      </button>

      {/* Album column on desktop */}
      {showAlbum && (
        <div className="hidden lg:block w-44 shrink-0 truncate text-sm text-zinc-400">
          {track.album || '—'}
        </div>
      )}

      {/* Right controls */}
      <div className="flex shrink-0 items-center gap-1">
        {isLoopingThis && (
          <span
            className="flex h-7 w-7 items-center justify-center rounded-full bg-[#1ed760]/15 text-[#1ed760]"
            title="Looping this song"
          >
            <Repeat1 className="h-3.5 w-3.5" />
          </span>
        )}
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            toggleLike(track);
          }}
          aria-label={liked ? 'Remove from Liked Songs' : 'Add to Liked Songs'}
          className={`flex h-10 w-10 items-center justify-center rounded-full transition-colors ${
            liked
              ? 'text-[#1ed760] hover:bg-white/10'
              : 'text-zinc-500 hover:text-white hover:bg-white/10 sm:opacity-0 sm:group-hover:opacity-100 focus:opacity-100'
          }`}
        >
          <Heart className={`h-4 w-4 ${liked ? 'fill-[#1ed760]' : ''}`} />
        </button>

        <span className="hidden sm:inline-block w-11 text-right text-xs tabular-nums text-zinc-400">
          {track.duration > 0 ? formatTime(track.duration) : '--:--'}
        </span>

        {/* Overflow menu */}
        <div className="relative" ref={menuRef}>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setMenuOpen((o) => !o);
            }}
            aria-label={`More options for ${track.title}`}
            className="flex h-10 w-10 items-center justify-center rounded-full text-zinc-400 transition-colors hover:bg-white/10 hover:text-white"
          >
            <MoreVertical className="h-4 w-4" />
          </button>

          {menuOpen && (
            <div className="absolute right-0 top-full z-40 mt-1 w-52 overflow-hidden rounded-xl border border-white/10 bg-[#1a1a22] p-1.5 shadow-2xl shadow-black/60 backdrop-blur-xl animate-fade-in">
              <button
                type="button"
                onClick={() => {
                  void toggleLoopTrack(track, contextTracks);
                  setMenuOpen(false);
                }}
                className={`flex w-full items-center gap-2.5 rounded-lg px-3 py-2.5 text-left text-sm hover:bg-white/10 ${
                  isLoopingThis ? 'text-[#1ed760] font-semibold' : 'text-zinc-200'
                }`}
              >
                <Repeat1 className={`h-4 w-4 ${isLoopingThis ? 'text-[#1ed760]' : 'text-zinc-400'}`} />
                {isLoopingThis ? 'Stop looping song' : 'Loop this song'}
              </button>
              <button
                type="button"
                onClick={() => {
                  playNextInQueue(track);
                  setMenuOpen(false);
                }}
                className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2.5 text-left text-sm text-zinc-200 hover:bg-white/10"
              >
                <SkipForward className="h-4 w-4 text-zinc-400" />
                Play next
              </button>
              <button
                type="button"
                onClick={() => {
                  addToQueue(track);
                  setMenuOpen(false);
                }}
                className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2.5 text-left text-sm text-zinc-200 hover:bg-white/10"
              >
                <ListEnd className="h-4 w-4 text-zinc-400" />
                Add to queue
              </button>
              <button
                type="button"
                onClick={() => {
                  setPlaylistPickerTrack(track);
                  setMenuOpen(false);
                }}
                className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2.5 text-left text-sm text-zinc-200 hover:bg-white/10"
              >
                <ListPlus className="h-4 w-4 text-zinc-400" />
                Add to playlist
              </button>
              {onMoveUp && (
                <button
                  type="button"
                  onClick={() => {
                    onMoveUp();
                    setMenuOpen(false);
                  }}
                  className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2.5 text-left text-sm text-zinc-200 hover:bg-white/10"
                >
                  <ArrowUp className="h-4 w-4 text-zinc-400" />
                  Move up
                </button>
              )}
              {onMoveDown && (
                <button
                  type="button"
                  onClick={() => {
                    onMoveDown();
                    setMenuOpen(false);
                  }}
                  className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2.5 text-left text-sm text-zinc-200 hover:bg-white/10"
                >
                  <ArrowDown className="h-4 w-4 text-zinc-400" />
                  Move down
                </button>
              )}
              {onRemoveFromPlaylist && (
                <button
                  type="button"
                  onClick={() => {
                    onRemoveFromPlaylist();
                    setMenuOpen(false);
                  }}
                  className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2.5 text-left text-sm text-amber-300 hover:bg-amber-500/10"
                >
                  <Trash2 className="h-4 w-4" />
                  Remove from playlist
                </button>
              )}
              {track.sourceType === 'local' && (
                <button
                  type="button"
                  onClick={() => {
                    void deleteLocalTrack(track.id);
                    setMenuOpen(false);
                  }}
                  className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2.5 text-left text-sm text-rose-400 hover:bg-rose-500/10"
                >
                  <Trash2 className="h-4 w-4" />
                  Delete local file
                </button>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
