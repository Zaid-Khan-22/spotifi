import React from 'react';
import {
  Heart,
  ListMusic,
  Loader2,
  Maximize2,
  Pause,
  Play,
  Repeat,
  Repeat1,
  Shuffle,
  SkipBack,
  SkipForward,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { useSpotizy } from '../context/SpotizyContext';
import { formatTime } from '../utils/formatTime';
import { CoverArt } from './CoverArt';

export const MiniPlayer: React.FC = () => {
  const {
    player,
    currentTrack,
    togglePlay,
    next,
    previous,
    seek,
    setVolume,
    toggleMute,
    toggleShuffle,
    cycleRepeatMode,
    isLiked,
    toggleLike,
    setFullPlayerOpen,
    isQueueDrawerOpen,
    setQueueDrawerOpen,
  } = useSpotizy();

  if (!currentTrack) {
    return (
      <div className="hidden md:flex h-20 shrink-0 items-center justify-between border-t border-white/[0.06] bg-[#0d0d11]/95 px-6 backdrop-blur-xl">
        <div className="flex items-center gap-3 text-sm text-zinc-500">
          <div className="h-11 w-11 rounded-lg bg-zinc-900 border border-white/[0.05]" />
          <div>
            <p className="font-medium text-zinc-300">Nothing playing yet</p>
            <p className="text-xs text-zinc-500">Pick a starter track or drop your MP3/FLAC files</p>
          </div>
        </div>
        <div className="text-xs font-medium uppercase tracking-wider text-zinc-600">
          Spotifi Offline Engine
        </div>
      </div>
    );
  }

  const progressPct =
    player.duration > 0 ? Math.min(100, (player.currentTime / player.duration) * 100) : 0;
  const liked = isLiked(currentTrack.id);

  return (
    <>
      {/* Mobile persistent mini-player bar directly above BottomNav */}
      <div className="md:hidden shrink-0 px-2 pb-1.5">
        <div
          className="relative overflow-hidden rounded-2xl border border-white/[0.08] bg-[#17171f]/95 shadow-2xl shadow-black/60 backdrop-blur-xl"
          style={{
            backgroundImage: currentTrack.accentColor
              ? `linear-gradient(90deg, ${currentTrack.accentColor}22 0%, rgba(23,23,31,0.95) 55%)`
              : undefined,
          }}
        >
          <div className="flex h-[62px] items-center gap-3 px-2.5">
            <button
              type="button"
              onClick={() => setFullPlayerOpen(true)}
              className="flex min-w-0 flex-1 items-center gap-3 text-left"
              aria-label="Open full player"
            >
              <CoverArt
                src={currentTrack.coverUrl}
                title={currentTrack.title}
                artist={currentTrack.artist}
                className="h-11 w-11 shadow-md"
                rounded="rounded-lg"
              />
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold text-white">{currentTrack.title}</p>
                <p className="truncate text-xs text-zinc-400">
                  {player.error ? (
                    <span className="text-rose-400">{player.error}</span>
                  ) : (
                    currentTrack.artist
                  )}
                </p>
              </div>
            </button>

            <div className="flex shrink-0 items-center">
              <button
                type="button"
                onClick={() => toggleLike(currentTrack)}
                aria-label={liked ? 'Unlike track' : 'Like track'}
                className={`flex h-11 w-11 items-center justify-center rounded-full ${
                  liked ? 'text-[#1ed760]' : 'text-zinc-300'
                }`}
              >
                <Heart className={`h-5 w-5 ${liked ? 'fill-[#1ed760]' : ''}`} />
              </button>
              <button
                type="button"
                onClick={() => void togglePlay()}
                aria-label={player.isPlaying ? 'Pause' : 'Play'}
                className="flex h-11 w-11 items-center justify-center rounded-full text-white"
              >
                {player.isLoading ? (
                  <Loader2 className="h-6 w-6 animate-spin text-[#1ed760]" />
                ) : player.isPlaying ? (
                  <Pause className="h-6 w-6 fill-white" />
                ) : (
                  <Play className="h-6 w-6 fill-white translate-x-[1px]" />
                )}
              </button>
            </div>
          </div>

          {/* Slim bottom progress line */}
          <div className="h-[2.5px] w-full bg-white/10">
            <div
              className="h-full bg-[#1ed760] transition-[width] duration-150"
              style={{ width: `${progressPct}%` }}
            />
          </div>
        </div>
      </div>

      {/* Desktop / Tablet fixed bottom player bar */}
      <footer className="hidden md:grid h-[86px] shrink-0 grid-cols-[minmax(200px,1fr)_minmax(340px,1.6fr)_minmax(200px,1fr)] items-center gap-4 border-t border-white/[0.07] bg-[#0b0b0f]/95 px-5 backdrop-blur-xl">
        {/* Track Info */}
        <div className="flex min-w-0 items-center gap-3.5">
          <button
            type="button"
            onClick={() => setFullPlayerOpen(true)}
            className="group relative shrink-0 overflow-hidden rounded-lg"
            title="Open Now Playing"
          >
            <CoverArt
              src={currentTrack.coverUrl}
              title={currentTrack.title}
              artist={currentTrack.artist}
              className="h-14 w-14"
              rounded="rounded-lg"
            />
            <div className="absolute inset-0 flex items-center justify-center bg-black/45 opacity-0 transition-opacity group-hover:opacity-100">
              <Maximize2 className="h-4 w-4 text-white" />
            </div>
          </button>

          <div className="min-w-0 flex-1">
            <button
              type="button"
              onClick={() => setFullPlayerOpen(true)}
              className="block max-w-full truncate text-sm font-semibold text-white hover:underline text-left"
            >
              {currentTrack.title}
            </button>
            <p className="truncate text-xs text-zinc-400">
              {player.error ? (
                <span className="text-rose-400">{player.error}</span>
              ) : (
                currentTrack.artist
              )}
            </p>
          </div>

          <button
            type="button"
            onClick={() => toggleLike(currentTrack)}
            aria-label={liked ? 'Remove from Liked Songs' : 'Save to Liked Songs'}
            className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full transition-colors ${
              liked
                ? 'text-[#1ed760] hover:bg-white/10'
                : 'text-zinc-400 hover:text-white hover:bg-white/10'
            }`}
          >
            <Heart className={`h-4 w-4 ${liked ? 'fill-[#1ed760]' : ''}`} />
          </button>
        </div>

        {/* Center Transport & Scrub Bar */}
        <div className="flex flex-col items-center gap-1.5">
          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={toggleShuffle}
              aria-label="Toggle Fisher-Yates shuffle"
              title={player.isShuffle ? 'Shuffle: On' : 'Shuffle: Off'}
              className={`relative flex h-8 w-8 items-center justify-center rounded-full transition-colors ${
                player.isShuffle ? 'text-[#1ed760]' : 'text-zinc-400 hover:text-white'
              }`}
            >
              <Shuffle className="h-4 w-4" />
              {player.isShuffle && (
                <span className="absolute -bottom-0.5 h-1 w-1 rounded-full bg-[#1ed760]" />
              )}
            </button>

            <button
              type="button"
              onClick={() => void previous()}
              aria-label="Previous track"
              className="flex h-8 w-8 items-center justify-center rounded-full text-zinc-300 transition-colors hover:text-white"
            >
              <SkipBack className="h-5 w-5 fill-current" />
            </button>

            <button
              type="button"
              onClick={() => void togglePlay()}
              aria-label={player.isPlaying ? 'Pause' : 'Play'}
              className="flex h-10 w-10 items-center justify-center rounded-full bg-white text-black shadow-lg transition-transform hover:scale-105 active:scale-95"
            >
              {player.isLoading ? (
                <Loader2 className="h-5 w-5 animate-spin" />
              ) : player.isPlaying ? (
                <Pause className="h-5 w-5 fill-black" />
              ) : (
                <Play className="h-5 w-5 fill-black translate-x-[1px]" />
              )}
            </button>

            <button
              type="button"
              onClick={() => void next()}
              aria-label="Next track"
              className="flex h-8 w-8 items-center justify-center rounded-full text-zinc-300 transition-colors hover:text-white"
            >
              <SkipForward className="h-5 w-5 fill-current" />
            </button>

            <button
              type="button"
              onClick={cycleRepeatMode}
              aria-label={`Repeat mode: ${player.repeatMode}`}
              title={`Repeat: ${player.repeatMode}`}
              className={`relative flex h-8 w-8 items-center justify-center rounded-full transition-colors ${
                player.repeatMode !== 'off' ? 'text-[#1ed760]' : 'text-zinc-400 hover:text-white'
              }`}
            >
              {player.repeatMode === 'one' ? (
                <Repeat1 className="h-4 w-4" />
              ) : (
                <Repeat className="h-4 w-4" />
              )}
              {player.repeatMode !== 'off' && (
                <span className="absolute -bottom-0.5 h-1 w-1 rounded-full bg-[#1ed760]" />
              )}
            </button>
          </div>

          <div className="flex w-full max-w-lg items-center gap-2.5">
            <span className="w-10 text-right text-[11px] tabular-nums text-zinc-400">
              {formatTime(player.currentTime)}
            </span>
            <input
              type="range"
              min={0}
              max={player.duration || 0}
              step={0.1}
              value={Math.min(player.currentTime, player.duration || 0)}
              onChange={(e) => seek(Number(e.target.value))}
              aria-label="Seek track position"
              className="spotizy-range h-4 w-full"
              style={{
                background: `linear-gradient(to right, #1ed760 0%, #1ed760 ${progressPct}%, rgba(255,255,255,0.16) ${progressPct}%, rgba(255,255,255,0.16) 100%)`,
                backgroundSize: '100% 4px',
                backgroundRepeat: 'no-repeat',
                backgroundPosition: 'center',
              }}
            />
            <span className="w-10 text-[11px] tabular-nums text-zinc-400">
              {formatTime(player.duration)}
            </span>
          </div>
        </div>

        {/* Right Controls: Queue, Volume, Fullscreen */}
        <div className="flex items-center justify-end gap-2">
          <button
            type="button"
            onClick={() => setQueueDrawerOpen(!isQueueDrawerOpen)}
            aria-label="Toggle queue panel"
            title="Up Next Queue"
            className={`flex h-9 w-9 items-center justify-center rounded-full transition-colors ${
              isQueueDrawerOpen
                ? 'bg-white/10 text-[#1ed760]'
                : 'text-zinc-400 hover:bg-white/10 hover:text-white'
            }`}
          >
            <ListMusic className="h-4 w-4" />
          </button>

          <button
            type="button"
            onClick={toggleMute}
            aria-label={player.isMuted ? 'Unmute' : 'Mute'}
            className="flex h-9 w-9 items-center justify-center rounded-full text-zinc-400 transition-colors hover:bg-white/10 hover:text-white"
          >
            {player.isMuted || player.volume === 0 ? (
              <VolumeX className="h-4 w-4" />
            ) : (
              <Volume2 className="h-4 w-4" />
            )}
          </button>

          <input
            type="range"
            min={0}
            max={1}
            step={0.01}
            value={player.isMuted ? 0 : player.volume}
            onChange={(e) => setVolume(Number(e.target.value))}
            aria-label="Volume"
            className="spotizy-range h-4 w-24"
            style={{
              background: `linear-gradient(to right, #f4f4f5 0%, #f4f4f5 ${(player.isMuted ? 0 : player.volume) * 100}%, rgba(255,255,255,0.18) ${(player.isMuted ? 0 : player.volume) * 100}%, rgba(255,255,255,0.18) 100%)`,
              backgroundSize: '100% 4px',
              backgroundRepeat: 'no-repeat',
              backgroundPosition: 'center',
            }}
          />

          <button
            type="button"
            onClick={() => setFullPlayerOpen(true)}
            aria-label="Expand Now Playing"
            title="Expand Now Playing"
            className="flex h-9 w-9 items-center justify-center rounded-full text-zinc-400 transition-colors hover:bg-white/10 hover:text-white"
          >
            <Maximize2 className="h-4 w-4" />
          </button>
        </div>
      </footer>
    </>
  );
};
