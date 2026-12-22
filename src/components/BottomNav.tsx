import React from 'react';
import { Compass, Home, Library, Search } from 'lucide-react';
import { useSpotizy } from '../context/SpotizyContext';

export const BottomNav: React.FC = () => {
  const { route, navigate } = useSpotizy();

  const items = [
    { id: 'home' as const, label: 'Home', icon: Home },
    { id: 'search' as const, label: 'Search', icon: Search },
    { id: 'library' as const, label: 'Library', icon: Library },
    { id: 'discover' as const, label: 'Discover', icon: Compass },
  ];

  return (
    <nav
      aria-label="Primary navigation"
      className="md:hidden shrink-0 border-t border-white/[0.07] bg-[#0b0b0e]/95 backdrop-blur-xl pb-safe"
    >
      <div className="grid grid-cols-4 px-1 pt-1 pb-1.5">
        {items.map((item) => {
          const Icon = item.icon;
          const active =
            route.page === item.id ||
            (item.id === 'library' && (route.page === 'playlist' || route.page === 'settings'));
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => navigate({ page: item.id })}
              className={`flex min-h-[52px] flex-col items-center justify-center gap-1 rounded-xl transition-colors ${
                active ? 'text-[#1ed760]' : 'text-zinc-400 active:text-white'
              }`}
            >
              <Icon className="h-5 w-5" />
              <span className="text-[11px] font-semibold tracking-tight">{item.label}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
};
