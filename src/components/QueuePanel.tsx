import React, { useState } from 'react';
import { ArrowDown, ArrowUp, Clock, ListMusic, Play, Trash2, X } from 'lucide-react';
import { useSpotizy } from '../context/SpotizyContext';
import { formatTime } from '../utils/formatTime';
import { CoverArt } from './CoverArt';

interface QueuePanelProps {
  onClose?: () => void;
  className?: string;
}

export const QueuePanel: React.FC<QueuePanelProps> = ({ onClose, className = '' }) => {
  const {
    player,
    currentTrack,
    activeQueueTracks,
    history,
    trackMap,
    jumpToQueueIndex,
    removeFromQueue,
    reorderQueue,
    clearUpcomingQueue,
    playTrack,
  } = useSpotizy();

  const [tab, setTab] = useState<'queue' | 'history'>('queue');

  const currentIdx = player.currentTrackId
    ? activeQueueTracks.findIndex((t) => t.id === player.currentTrackId)
    : -1;
  const upcomingItems = activeQueueTracks
    .map((track, idx) => ({ track, idx }))
    .filter(({ idx }) => idx > currentIdx);

  const historyTracks = history
    .map((h) => trackMap.get(h.trackId))
    .filter((t): t is NonNullable<typeof t> => Boolean(t));

  return (
    <div className={`flex h-full flex-col bg-[#101015] ${className}`}>
      {/* Header tabs */}
      <div className="flex items-center justify-between border-b border-white/[0.06] px-4 py-3">
        <div className="flex items-center gap-1 rounded-xl bg-white/[0.05] p-1">
          <button
            type="button"
            onClick={() => setTab('queue')}
            className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
              tab === 'queue' ? 'bg-white/15 text-white' : 'text-zinc-400 hover:text-zinc-200'
            }`}
          >
            <ListMusic className="h-3.5 w-3.5" />
            Up Next ({upcomingItems.length})
          </button>
          <button
            type="button"
            onClick={() => setTab('history')}
            className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
              tab === 'history' ? 'bg-white/15 text-white' : 'text-zinc-400 hover:text-zinc-200'
            }`}
          >
            <Clock className="h-3.5 w-3.5" />
            History
          </button>
        </div>

        {onClose && (
          <button
            type="button"
            onClick={onClose}
            aria-label="Close queue"
            className="flex h-9 w-9 items-center justify-center rounded-full text-zinc-400 hover:bg-white/10 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        )}
      </div>

      {/* Scroll body */}
      <div className="flex-1 overflow-y-auto px-3 py-3 space-y-4">
        {tab === 'queue' ? (
          <>
            {currentTrack && (
              <div>
                <p className="mb-2 px-2 text-[11px] font-bold uppercase tracking-wider text-zinc-500">
                  Now Playing
                </p>
                <div className="flex items-center gap-3 rounded-xl bg-white/[0.07] p-2">
                  <CoverArt
                    src={currentTrack.coverUrl}
                    title={currentTrack.title}
                    artist={currentTrack.artist}
                    className="h-11 w-11"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold text-[#1ed760]">
                      {currentTrack.title}
                    </p>
                    <p className="truncate text-xs text-zinc-400">{currentTrack.artist}</p>
                  </div>
                  <div className="flex h-3.5 items-end gap-[2px] pr-2">
                    <span
                      className={`w-[3px] rounded-full bg-[#1ed760] ${
                        player.isPlaying ? 'eq-bar-1' : 'h-1.5'
                      }`}
                    />
                    <span
                      className={`w-[3px] rounded-full bg-[#1ed760] ${
                        player.isPlaying ? 'eq-bar-2' : 'h-2.5'
                      }`}
                    />
                    <span
                      className={`w-[3px] rounded-full bg-[#1ed760] ${
                        player.isPlaying ? 'eq-bar-3' : 'h-1.5'
                      }`}
                    />
                  </div>
                </div>
              </div>
            )}

            <div>
              <div className="mb-2 flex items-center justify-between px-2">
                <span className="text-[11px] font-bold uppercase tracking-wider text-zinc-500">
                  {player.isShuffle ? 'Next in Shuffle' : 'Next in Queue'}
                </span>
                {upcomingItems.length > 0 && (
                  <button
                    type="button"
                    onClick={clearUpcomingQueue}
                    className="text-xs font-medium text-zinc-400 hover:text-white"
                  >
                    Clear
                  </button>
                )}
              </div>

              {upcomingItems.length === 0 ? (
                <div className="rounded-xl border border-dashed border-white/10 p-6 text-center text-xs text-zinc-500">
                  No upcoming tracks. Use any track menu to choose &ldquo;Play next&rdquo; or
                  &ldquo;Add to queue&rdquo;.
                </div>
              ) : (
                <div className="space-y-1">
                  {upcomingItems.map(({ track, idx }, pos) => (
                    <div
                      key={`${track.id}-${idx}`}
                      className="group flex items-center gap-2 rounded-xl p-2 hover:bg-white/[0.06]"
                    >
                      <button
                        type="button"
                        onClick={() => void jumpToQueueIndex(idx)}
                        className="flex min-w-0 flex-1 items-center gap-2.5 text-left"
                      >
                        <CoverArt
                          src={track.coverUrl}
                          title={track.title}
                          artist={track.artist}
                          className="h-10 w-10"
                        />
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-medium text-zinc-100">
                            {track.title}
                          </p>
                          <p className="truncate text-xs text-zinc-400">{track.artist}</p>
                        </div>
                      </button>

                      <div className="flex shrink-0 items-center gap-0.5">
                        <button
                          type="button"
                          disabled={pos === 0}
                          onClick={() => reorderQueue(idx, idx - 1)}
                          aria-label="Move up in queue"
                          className="flex h-8 w-8 items-center justify-center rounded-lg text-zinc-500 hover:bg-white/10 hover:text-white disabled:opacity-25"
                        >
                          <ArrowUp className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          disabled={pos === upcomingItems.length - 1}
                          onClick={() => reorderQueue(idx, idx + 1)}
                          aria-label="Move down in queue"
                          className="flex h-8 w-8 items-center justify-center rounded-lg text-zinc-500 hover:bg-white/10 hover:text-white disabled:opacity-25"
                        >
                          <ArrowDown className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => removeFromQueue(idx)}
                          aria-label="Remove from queue"
                          className="flex h-8 w-8 items-center justify-center rounded-lg text-zinc-500 hover:bg-rose-500/15 hover:text-rose-400"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </>
        ) : historyTracks.length === 0 ? (
          <div className="rounded-xl border border-dashed border-white/10 p-6 text-center text-xs text-zinc-500">
            Tracks you play will appear here so you can jump back anytime.
          </div>
        ) : (
          <div className="space-y-1">
            {historyTracks.map((track) => (
              <button
                key={track.id}
                type="button"
                onClick={() => void playTrack(track)}
                className="group flex w-full items-center gap-3 rounded-xl p-2 text-left hover:bg-white/[0.06]"
              >
                <div className="relative">
                  <CoverArt
                    src={track.coverUrl}
                    title={track.title}
                    artist={track.artist}
                    className="h-10 w-10"
                  />
                  <div className="absolute inset-0 hidden items-center justify-center rounded-lg bg-black/50 group-hover:flex">
                    <Play className="h-4 w-4 fill-white text-white" />
                  </div>
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium text-zinc-100">{track.title}</p>
                  <p className="truncate text-xs text-zinc-400">{track.artist}</p>
                </div>
                <span className="text-xs tabular-nums text-zinc-500">
                  {track.duration > 0 ? formatTime(track.duration) : '--:--'}
                </span>
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
