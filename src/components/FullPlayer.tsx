import React, { useState } from 'react';
import {
  ChevronDown,
  Gauge,
  Heart,
  ListMusic,
  ListPlus,
  Loader2,
  Pause,
  Play,
  Repeat,
  Repeat1,
  RotateCcw,
  RotateCw,
  Shuffle,
  SkipBack,
  SkipForward,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { useSpotizy } from '../context/SpotizyContext';
import { formatTime } from '../utils/formatTime';
import { CoverArt } from './CoverArt';
import { QueuePanel } from './QueuePanel';

const SPEED_OPTIONS = [0.75, 1, 1.25, 1.5, 2];

export const FullPlayer: React.FC = () => {
  const {
    isFullPlayerOpen,
    setFullPlayerOpen,
    player,
    currentTrack,
    togglePlay,
    next,
    previous,
    seek,
    seekBy,
    setVolume,
    toggleMute,
    toggleShuffle,
    setRepeatMode,
    setPlaybackRate,
    isLiked,
    toggleLike,
    setPlaylistPickerTrack,
  } = useSpotizy();

  const [showQueue, setShowQueue] = useState(false);

  if (!isFullPlayerOpen || !currentTrack) return null;

  const liked = isLiked(currentTrack.id);
  const progressPct =
    player.duration > 0 ? Math.min(100, (player.currentTime / player.duration) * 100) : 0;
  const accent = currentTrack.accentColor || '#1ed760';

  const cycleSpeed = () => {
    const idx = SPEED_OPTIONS.indexOf(player.playbackRate);
    const nextRate = SPEED_OPTIONS[(idx + 1) % SPEED_OPTIONS.length];
    setPlaybackRate(nextRate);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex flex-col bg-[#09090b] text-white animate-slide-up pt-safe pb-safe"
      style={{
        backgroundImage: `radial-gradient(circle at 50% 18%, ${accent}38 0%, rgba(9,9,11,0.92) 55%, #09090b 100%)`,
      }}
    >
      {/* Top Bar */}
      <div className="flex shrink-0 items-center justify-between px-4 py-3 md:px-8">
        <button
          type="button"
          onClick={() => {
            setShowQueue(false);
            setFullPlayerOpen(false);
          }}
          aria-label="Minimize player"
          className="flex h-11 w-11 items-center justify-center rounded-full bg-white/[0.06] text-zinc-200 hover:bg-white/[0.12]"
        >
          <ChevronDown className="h-6 w-6" />
        </button>

        <div className="text-center min-w-0 px-3">
          <p className="text-[11px] font-bold uppercase tracking-widest text-zinc-400">
            Now Playing • {currentTrack.sourceType === 'local' ? 'Offline' : currentTrack.sourceType === 'audius' ? 'Stream' : 'Starter'}
          </p>
          <p className="truncate text-xs font-medium text-zinc-300">
            {currentTrack.album || 'Spotifi Library'}
          </p>
        </div>

        <button
          type="button"
          onClick={() => setPlaylistPickerTrack(currentTrack)}
          aria-label="Add to playlist"
          className="flex h-11 w-11 items-center justify-center rounded-full bg-white/[0.06] text-zinc-200 hover:bg-white/[0.12]"
        >
          <ListPlus className="h-5 w-5" />
        </button>
      </div>

      {/* Content */}
      <div className="flex min-h-0 flex-1 flex-col justify-between px-6 pb-6 md:mx-auto md:w-full md:max-w-xl md:justify-center md:gap-7">
        {/* Artwork */}
        <div className="flex flex-1 items-center justify-center py-4 md:flex-none">
          <div className="relative aspect-square w-full max-w-[340px] md:max-w-[360px]">
            <div
              className="absolute -inset-3 rounded-3xl opacity-35 blur-2xl transition-colors duration-500"
              style={{ backgroundColor: accent }}
            />
            <CoverArt
              src={currentTrack.coverUrl}
              title={currentTrack.title}
              artist={currentTrack.artist}
              className={`relative h-full w-full shadow-2xl shadow-black/70 transition-transform duration-300 ${
                player.isPlaying ? 'scale-100' : 'scale-[0.94]'
              }`}
              rounded="rounded-2xl"
            />
          </div>
        </div>

        {/* Title / Artist / Like */}
        <div className="space-y-5">
          <div className="flex items-center justify-between gap-4">
            <div className="min-w-0">
              <h2 className="truncate text-2xl font-extrabold tracking-tight text-white">
                {currentTrack.title}
              </h2>
              <p className="mt-0.5 truncate text-base font-medium text-zinc-400">
                {currentTrack.artist}
              </p>
              {player.error && (
                <p className="mt-1 text-xs font-medium text-rose-400">{player.error}</p>
              )}
            </div>

            <button
              type="button"
              onClick={() => toggleLike(currentTrack)}
              aria-label={liked ? 'Remove from Liked Songs' : 'Save to Liked Songs'}
              className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-full transition-transform active:scale-90 ${
                liked ? 'text-[#1ed760]' : 'text-zinc-300 hover:bg-white/10'
              }`}
            >
              <Heart className={`h-7 w-7 ${liked ? 'fill-[#1ed760]' : ''}`} />
            </button>
          </div>

          {/* Scrub bar */}
          <div className="space-y-1.5">
            <input
              type="range"
              min={0}
              max={player.duration || 0}
              step={0.1}
              value={Math.min(player.currentTime, player.duration || 0)}
              onChange={(e) => seek(Number(e.target.value))}
              aria-label="Seek progress"
              className="spotizy-range h-6 w-full"
              style={{
                background: `linear-gradient(to right, #1ed760 0%, #1ed760 ${progressPct}%, rgba(255,255,255,0.2) ${progressPct}%, rgba(255,255,255,0.2) 100%)`,
                backgroundSize: '100% 5px',
                backgroundRepeat: 'no-repeat',
                backgroundPosition: 'center',
              }}
            />
            <div className="flex justify-between text-xs font-medium tabular-nums text-zinc-400">
              <span>{formatTime(player.currentTime)}</span>
              <span>{formatTime(player.duration)}</span>
            </div>
          </div>

          {/* Primary Controls */}
          <div className="flex items-center justify-between pt-1">
            <button
              type="button"
              onClick={toggleShuffle}
              aria-label="Toggle shuffle"
              className={`relative flex h-11 w-11 items-center justify-center rounded-full transition-colors ${
                player.isShuffle ? 'text-[#1ed760]' : 'text-zinc-400 hover:text-white'
              }`}
            >
              <Shuffle className="h-5 w-5" />
              {player.isShuffle && (
                <span className="absolute bottom-1 h-1.5 w-1.5 rounded-full bg-[#1ed760]" />
              )}
            </button>

            <button
              type="button"
              onClick={() => seekBy(-10)}
              aria-label="Rewind 10 seconds"
              className="relative flex h-11 w-11 items-center justify-center rounded-full text-zinc-300 active:scale-90"
            >
              <RotateCcw className="h-5 w-5" />
              <span className="absolute text-[7.5px] font-bold mt-[1px]">10</span>
            </button>

            <button
              type="button"
              onClick={() => void previous()}
              aria-label="Previous"
              className="flex h-12 w-12 items-center justify-center rounded-full text-white transition-transform active:scale-90"
            >
              <SkipBack className="h-7 w-7 fill-white" />
            </button>

            <button
              type="button"
              onClick={() => void togglePlay()}
              aria-label={player.isPlaying ? 'Pause' : 'Play'}
              className="flex h-[68px] w-[68px] items-center justify-center rounded-full bg-[#1ed760] text-black shadow-2xl shadow-[#1ed760]/25 transition-transform hover:scale-105 active:scale-95"
            >
              {player.isLoading ? (
                <Loader2 className="h-8 w-8 animate-spin" />
              ) : player.isPlaying ? (
                <Pause className="h-8 w-8 fill-black" />
              ) : (
                <Play className="h-8 w-8 fill-black translate-x-[2px]" />
              )}
            </button>

            <button
              type="button"
              onClick={() => void next()}
              aria-label="Next"
              className="flex h-12 w-12 items-center justify-center rounded-full text-white transition-transform active:scale-90"
            >
              <SkipForward className="h-7 w-7 fill-white" />
            </button>

            <button
              type="button"
              onClick={() => seekBy(10)}
              aria-label="Fast forward 10 seconds"
              className="relative flex h-11 w-11 items-center justify-center rounded-full text-zinc-300 active:scale-90"
            >
              <RotateCw className="h-5 w-5" />
              <span className="absolute text-[7.5px] font-bold mt-[1px]">10</span>
            </button>

            <div className="w-11" />
          </div>

          {/* Explicit Loop Song / Loop Playlist pills */}
          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => setRepeatMode(player.repeatMode === 'one' ? 'off' : 'one')}
              className={`flex h-10 items-center justify-center gap-2 rounded-full border text-xs font-semibold transition-all ${
                player.repeatMode === 'one'
                  ? 'border-[#1ed760]/50 bg-[#1ed760]/15 text-[#1ed760]'
                  : 'border-white/10 bg-white/[0.06] text-zinc-300 hover:bg-white/[0.12]'
              }`}
            >
              <Repeat1 className="h-4 w-4" />
              {player.repeatMode === 'one' ? 'Looping Song' : 'Loop Song'}
            </button>
            <button
              type="button"
              onClick={() => setRepeatMode(player.repeatMode === 'all' ? 'off' : 'all')}
              className={`flex h-10 items-center justify-center gap-2 rounded-full border text-xs font-semibold transition-all ${
                player.repeatMode === 'all'
                  ? 'border-[#1ed760]/50 bg-[#1ed760]/15 text-[#1ed760]'
                  : 'border-white/10 bg-white/[0.06] text-zinc-300 hover:bg-white/[0.12]'
              }`}
            >
              <Repeat className="h-4 w-4" />
              {player.repeatMode === 'all' ? 'Looping Playlist' : 'Loop Playlist'}
            </button>
          </div>

          {/* Bottom Utility Row */}
          <div className="flex items-center justify-between gap-4 pt-2">
            <button
              type="button"
              onClick={cycleSpeed}
              className="flex h-10 items-center gap-1.5 rounded-full bg-white/[0.08] px-3.5 text-xs font-semibold text-zinc-200 hover:bg-white/[0.14]"
              aria-label="Cycle playback speed"
            >
              <Gauge className="h-3.5 w-3.5 text-[#1ed760]" />
              {player.playbackRate}x
            </button>

            <div className="hidden sm:flex items-center gap-2">
              <button
                type="button"
                onClick={toggleMute}
                className="flex h-9 w-9 items-center justify-center rounded-full text-zinc-300 hover:bg-white/10"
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
                className="spotizy-range h-4 w-24"
                style={{
                  background: `linear-gradient(to right, #fff 0%, #fff ${(player.isMuted ? 0 : player.volume) * 100}%, rgba(255,255,255,0.2) ${(player.isMuted ? 0 : player.volume) * 100}%, rgba(255,255,255,0.2) 100%)`,
                  backgroundSize: '100% 4px',
                  backgroundRepeat: 'no-repeat',
                  backgroundPosition: 'center',
                }}
              />
            </div>

            <button
              type="button"
              onClick={() => setShowQueue(true)}
              className="flex h-10 items-center gap-2 rounded-full bg-white/[0.08] px-4 text-xs font-semibold text-zinc-200 hover:bg-white/[0.14]"
            >
              <ListMusic className="h-4 w-4 text-[#1ed760]" />
              Queue
            </button>
          </div>
        </div>
      </div>

      {/* Slide-up Queue Sheet */}
      {showQueue && (
        <div className="absolute inset-0 z-10 flex flex-col justify-end bg-black/60 backdrop-blur-sm">
          <div className="h-[78%] w-full overflow-hidden rounded-t-3xl border-t border-white/10 bg-[#101015] shadow-2xl animate-slide-up md:mx-auto md:max-w-xl">
            <QueuePanel onClose={() => setShowQueue(false)} />
          </div>
        </div>
      )}
    </div>
  );
};
