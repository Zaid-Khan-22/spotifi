import React, { useEffect, useRef, useState } from 'react';
import { SpotizyProvider, useSpotizy } from './context/SpotizyContext';
import { Sidebar } from './components/Sidebar';
import { BottomNav } from './components/BottomNav';
import { MiniPlayer } from './components/MiniPlayer';
import { FullPlayer } from './components/FullPlayer';
import { QueuePanel } from './components/QueuePanel';
import {
  AddToPlaylistModal,
  CreateEditPlaylistModal,
  GlobalDropOverlay,
  ImportProgressBanner,
  ToastContainer,
} from './components/Modals';
import { Home } from './pages/Home';
import { Search } from './pages/Search';
import { Library } from './pages/Library';
import { PlaylistDetail } from './pages/PlaylistDetail';
import { Discover } from './pages/Discover';
import { Settings } from './pages/Settings';

const AppShell: React.FC = () => {
  const {
    isReady,
    route,
    currentTrack,
    isQueueDrawerOpen,
    setQueueDrawerOpen,
    importFiles,
  } = useSpotizy();

  const [isDragging, setIsDragging] = useState(false);
  const dragDepthRef = useRef(0);
  const mainScrollRef = useRef<HTMLElement | null>(null);

  // Scroll main view back to top on route changes
  useEffect(() => {
    mainScrollRef.current?.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  }, [route]);

  // Global desktop drag-and-drop import handlers
  useEffect(() => {
    const onDragEnter = (e: DragEvent) => {
      if (!e.dataTransfer?.types.includes('Files')) return;
      e.preventDefault();
      dragDepthRef.current++;
      setIsDragging(true);
    };
    const onDragOver = (e: DragEvent) => {
      if (!e.dataTransfer?.types.includes('Files')) return;
      e.preventDefault();
    };
    const onDragLeave = (e: DragEvent) => {
      e.preventDefault();
      dragDepthRef.current = Math.max(0, dragDepthRef.current - 1);
      if (dragDepthRef.current === 0) setIsDragging(false);
    };
    const onDrop = (e: DragEvent) => {
      e.preventDefault();
      dragDepthRef.current = 0;
      setIsDragging(false);
      if (e.dataTransfer?.files && e.dataTransfer.files.length > 0) {
        void importFiles(e.dataTransfer.files);
      }
    };

    window.addEventListener('dragenter', onDragEnter);
    window.addEventListener('dragover', onDragOver);
    window.addEventListener('dragleave', onDragLeave);
    window.addEventListener('drop', onDrop);
    return () => {
      window.removeEventListener('dragenter', onDragEnter);
      window.removeEventListener('dragover', onDragOver);
      window.removeEventListener('dragleave', onDragLeave);
      window.removeEventListener('drop', onDrop);
    };
  }, [importFiles]);

  const renderPage = () => {
    switch (route.page) {
      case 'home':
        return <Home />;
      case 'search':
        return <Search />;
      case 'library':
        return <Library initialFilter={route.filter} />;
      case 'playlist':
        return <PlaylistDetail playlistId={route.playlistId} />;
      case 'discover':
        return <Discover />;
      case 'settings':
        return <Settings />;
      default:
        return <Home />;
    }
  };

  if (!isReady) {
    return (
      <div className="flex h-full w-full flex-col items-center justify-center bg-[#09090b] text-white">
        <div className="flex h-16 w-16 items-center justify-center rounded-full bg-[#0a0e0c] ring-[3px] ring-[#1ed760] shadow-2xl shadow-[#1ed760]/25 animate-pulse">
          <svg viewBox="0 0 32 32" className="h-10 w-10" fill="none">
            <g transform="rotate(8 16 16)" strokeLinecap="round">
              <path d="M6.5 11.5 Q16 7.8 25.5 12" stroke="#1ed760" strokeWidth="3.1" />
              <path d="M8.2 17 Q16 14 23.8 17.5" stroke="#1ed760" strokeWidth="2.6" />
              <path d="M10 22.2 Q16 19.8 22 22.6" stroke="#1ed760" strokeWidth="2.2" />
            </g>
          </svg>
        </div>
        <p className="mt-4 text-sm font-semibold tracking-wide text-zinc-400">Loading Spotifi…</p>
      </div>
    );
  }

  const ambientAccent = currentTrack?.accentColor || '#1ed760';

  return (
    <div className="flex h-full w-full flex-col overflow-hidden bg-[#09090b] text-zinc-100">
      {/* Main Area: Sidebar + Content + Optional Desktop Queue Drawer */}
      <div className="flex min-h-0 flex-1 overflow-hidden">
        <Sidebar />

        <main
          ref={mainScrollRef}
          className="relative flex-1 overflow-y-auto pt-safe pl-safe pr-safe"
          style={{
            backgroundImage: `radial-gradient(ellipse 80% 42% at 50% -10%, ${ambientAccent}22 0%, rgba(9,9,11,0) 70%)`,
          }}
        >
          <div className="mx-auto w-full max-w-6xl px-4 py-5 sm:px-6 lg:px-8">
            {renderPage()}
          </div>
        </main>

        {/* Desktop Queue Right Drawer */}
        {isQueueDrawerOpen && (
          <aside className="hidden md:flex w-80 shrink-0 flex-col border-l border-white/[0.07] bg-[#101015]">
            <QueuePanel onClose={() => setQueueDrawerOpen(false)} />
          </aside>
        )}
      </div>

      {/* Persistent Player Bar (Desktop footer & Mobile mini-player) */}
      <MiniPlayer />

      {/* Mobile Bottom Navigation */}
      <BottomNav />

      {/* Overlays & Modals */}
      <FullPlayer />
      <CreateEditPlaylistModal />
      <AddToPlaylistModal />
      <ImportProgressBanner />
      <ToastContainer />
      <GlobalDropOverlay active={isDragging} />
    </div>
  );
};

export function App() {
  return (
    <SpotizyProvider>
      <AppShell />
    </SpotizyProvider>
  );
}

export default App;
