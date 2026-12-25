import React from 'react';
import {
  Compass,
  FolderPlus,
  Heart,
  Home,
  Library,
  Plus,
  Search,
  Settings,
  Music2,
} from 'lucide-react';
import { useSpotizy } from '../context/SpotizyContext';

export const Sidebar: React.FC = () => {
  const {
    route,
    navigate,
    playlists,
    likedTrackIds,
    openFilePicker,
    setCreatePlaylistModalOpen,
  } = useSpotizy();

  const navItems = [
    { id: 'home' as const, label: 'Home', icon: Home },
    { id: 'search' as const, label: 'Search', icon: Search },
    { id: 'library' as const, label: 'Library', icon: Library },
    { id: 'discover' as const, label: 'Discover', icon: Compass },
  ];

  return (
    <aside className="hidden md:flex w-64 shrink-0 flex-col gap-3 border-r border-white/[0.06] bg-[#0b0b0e] p-3 pt-safe">
      {/* Brand */}
      <button
        type="button"
        onClick={() => navigate({ page: 'home' })}
        className="flex items-center gap-2.5 rounded-xl px-2.5 py-2 text-left transition-colors hover:bg-white/[0.04]"
      >
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#0a0e0c] ring-2 ring-[#1ed760] shadow-lg shadow-[#1ed760]/15">
          <svg viewBox="0 0 32 32" className="h-6 w-6" fill="none">
            <g transform="rotate(8 16 16)" strokeLinecap="round">
              <path d="M6.5 11.5 Q16 7.8 25.5 12" stroke="#1ed760" strokeWidth="3.1" />
              <path d="M8.2 17 Q16 14 23.8 17.5" stroke="#1ed760" strokeWidth="2.6" />
              <path d="M10 22.2 Q16 19.8 22 22.6" stroke="#1ed760" strokeWidth="2.2" />
            </g>
          </svg>
        </div>
        <div>
          <span className="text-lg font-extrabold tracking-tight text-white">Spotifi</span>
          <span className="block text-[10px] font-medium uppercase tracking-widest text-emerald-400/90">
            Offline • No Ads
          </span>
        </div>
      </button>

      {/* Primary Nav */}
      <nav className="flex flex-col gap-1 rounded-2xl bg-[#121217] p-2 border border-white/[0.04]">
        {navItems.map((item) => {
          const Icon = item.icon;
          const active = route.page === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => navigate({ page: item.id })}
              className={`flex h-11 items-center gap-3.5 rounded-xl px-3 text-sm font-semibold transition-all ${
                active
                  ? 'bg-white/[0.09] text-white shadow-sm'
                  : 'text-zinc-400 hover:bg-white/[0.05] hover:text-zinc-100'
              }`}
            >
              <Icon className={`h-5 w-5 ${active ? 'text-[#1ed760]' : ''}`} />
              <span>{item.label}</span>
            </button>
          );
        })}
      </nav>

      {/* Add Music CTA */}
      <button
        type="button"
        onClick={openFilePicker}
        className="flex h-11 items-center justify-center gap-2 rounded-xl bg-[#1ed760] px-4 text-sm font-bold text-black shadow-lg shadow-[#1ed760]/15 transition-all hover:bg-[#1fdf64] active:scale-[0.98]"
      >
        <FolderPlus className="h-4 w-4" />
        <span>Add Music</span>
      </button>

      {/* Playlists Section */}
      <div className="flex min-h-0 flex-1 flex-col rounded-2xl border border-white/[0.04] bg-[#121217] p-2">
        <div className="mb-1 flex items-center justify-between px-2 py-1.5">
          <span className="text-xs font-bold uppercase tracking-wider text-zinc-400">
            Playlists
          </span>
          <button
            type="button"
            onClick={() => setCreatePlaylistModalOpen(true)}
            aria-label="Create playlist"
            className="flex h-7 w-7 items-center justify-center rounded-lg text-zinc-400 hover:bg-white/10 hover:text-white"
          >
            <Plus className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto space-y-0.5 pr-1">
          <button
            type="button"
            onClick={() => navigate({ page: 'library', filter: 'liked' })}
            className={`flex w-full items-center gap-3 rounded-xl px-2 py-2 text-left transition-colors ${
              route.page === 'library' && route.filter === 'liked'
                ? 'bg-white/[0.09] text-white'
                : 'text-zinc-300 hover:bg-white/[0.05]'
            }`}
          >
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-emerald-500 to-indigo-700">
              <Heart className="h-4 w-4 fill-white text-white" />
            </div>
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold">Liked Songs</p>
              <p className="text-xs text-zinc-500">{likedTrackIds.length} tracks</p>
            </div>
          </button>

          {playlists.map((pl) => {
            const active = route.page === 'playlist' && route.playlistId === pl.id;
            return (
              <button
                key={pl.id}
                type="button"
                onClick={() => navigate({ page: 'playlist', playlistId: pl.id })}
                className={`flex w-full items-center gap-3 rounded-xl px-2 py-2 text-left transition-colors ${
                  active ? 'bg-white/[0.09] text-white' : 'text-zinc-300 hover:bg-white/[0.05]'
                }`}
              >
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-zinc-800 text-zinc-400">
                  <Music2 className="h-4 w-4" />
                </div>
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium">{pl.name}</p>
                  <p className="text-xs text-zinc-500">{pl.trackIds.length} tracks</p>
                </div>
              </button>
            );
          })}

          {playlists.length === 0 && (
            <p className="px-2 py-4 text-center text-xs text-zinc-500">
              Create your first playlist with the + button.
            </p>
          )}
        </div>

        {/* Settings footer link */}
        <button
          type="button"
          onClick={() => navigate({ page: 'settings' })}
          className={`mt-2 flex h-10 items-center gap-3 rounded-xl px-3 text-sm font-medium transition-colors ${
            route.page === 'settings'
              ? 'bg-white/[0.09] text-white'
              : 'text-zinc-400 hover:bg-white/[0.05] hover:text-zinc-100'
          }`}
        >
          <Settings className="h-4 w-4" />
          <span>Settings & Storage</span>
        </button>
      </div>
    </aside>
  );
};
