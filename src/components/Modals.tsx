import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  Loader2,
  Music2,
  Plus,
  UploadCloud,
  X,
} from 'lucide-react';
import { useSpotizy } from '../context/SpotizyContext';

export const CreateEditPlaylistModal: React.FC = () => {
  const {
    createPlaylistModalOpen,
    setCreatePlaylistModalOpen,
    editingPlaylist,
    setEditingPlaylist,
    createPlaylist,
    updatePlaylist,
    navigate,
  } = useSpotizy();

  const isOpen = createPlaylistModalOpen || Boolean(editingPlaylist);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');

  useEffect(() => {
    if (editingPlaylist) {
      setName(editingPlaylist.name);
      setDescription(editingPlaylist.description || '');
    } else if (createPlaylistModalOpen) {
      setName('');
      setDescription('');
    }
  }, [createPlaylistModalOpen, editingPlaylist]);

  if (!isOpen) return null;

  const close = () => {
    setCreatePlaylistModalOpen(false);
    setEditingPlaylist(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    if (editingPlaylist) {
      await updatePlaylist(editingPlaylist.id, { name: name.trim(), description: description.trim() });
    } else {
      const pl = await createPlaylist(name.trim(), description.trim());
      navigate({ page: 'playlist', playlistId: pl.id });
    }
    close();
  };

  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm animate-fade-in"
      onClick={close}
    >
      <div
        className="w-full max-w-md rounded-2xl border border-white/10 bg-[#15151b] p-6 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-4 flex items-center justify-between">
          <h3 className="text-lg font-bold text-white">
            {editingPlaylist ? 'Edit Playlist' : 'New Playlist'}
          </h3>
          <button
            type="button"
            onClick={close}
            aria-label="Close modal"
            className="flex h-9 w-9 items-center justify-center rounded-full text-zinc-400 hover:bg-white/10 hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4">
          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-zinc-400">
              Name
            </label>
            <input
              type="text"
              autoFocus
              required
              maxLength={80}
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g., Late Night Focus"
              className="h-11 w-full rounded-xl border border-white/10 bg-zinc-900 px-3.5 text-sm text-white placeholder-zinc-500 outline-none focus:border-[#1ed760]"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-zinc-400">
              Description (optional)
            </label>
            <textarea
              rows={2}
              maxLength={200}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Add a short note about this vibe..."
              className="w-full resize-none rounded-xl border border-white/10 bg-zinc-900 px-3.5 py-2.5 text-sm text-white placeholder-zinc-500 outline-none focus:border-[#1ed760]"
            />
          </div>

          <div className="flex items-center justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={close}
              className="h-10 rounded-full px-5 text-sm font-semibold text-zinc-300 hover:bg-white/10"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={!name.trim()}
              className="h-10 rounded-full bg-[#1ed760] px-6 text-sm font-bold text-black hover:bg-[#1fdf64] disabled:opacity-40"
            >
              {editingPlaylist ? 'Save' : 'Create'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export const AddToPlaylistModal: React.FC = () => {
  const {
    playlistPickerTrack,
    setPlaylistPickerTrack,
    playlists,
    addTrackToPlaylist,
    removeTrackFromPlaylist,
    createPlaylist,
  } = useSpotizy();

  const [newName, setNewName] = useState('');

  if (!playlistPickerTrack) return null;

  const close = () => {
    setPlaylistPickerTrack(null);
    setNewName('');
  };

  const handleQuickCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) return;
    const pl = await createPlaylist(newName.trim());
    await addTrackToPlaylist(pl.id, playlistPickerTrack);
    close();
  };

  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm animate-fade-in"
      onClick={close}
    >
      <div
        className="w-full max-w-md rounded-2xl border border-white/10 bg-[#15151b] p-5 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-3 flex items-center justify-between">
          <div className="min-w-0 pr-2">
            <h3 className="text-base font-bold text-white">Add to Playlist</h3>
            <p className="truncate text-xs text-zinc-400">{playlistPickerTrack.title}</p>
          </div>
          <button
            type="button"
            onClick={close}
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-zinc-400 hover:bg-white/10 hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={(e) => void handleQuickCreate(e)} className="mb-3 flex gap-2">
          <input
            type="text"
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            placeholder="Create new playlist & add..."
            className="h-10 flex-1 rounded-xl border border-white/10 bg-zinc-900 px-3 text-sm text-white placeholder-zinc-500 outline-none focus:border-[#1ed760]"
          />
          <button
            type="submit"
            disabled={!newName.trim()}
            className="flex h-10 items-center gap-1 rounded-xl bg-[#1ed760] px-3.5 text-sm font-bold text-black disabled:opacity-40"
          >
            <Plus className="h-4 w-4" />
            Add
          </button>
        </form>

        <div className="max-h-64 space-y-1 overflow-y-auto">
          {playlists.map((pl) => {
            const included = pl.trackIds.includes(playlistPickerTrack.id);
            return (
              <button
                key={pl.id}
                type="button"
                onClick={() => {
                  if (included) {
                    void removeTrackFromPlaylist(pl.id, playlistPickerTrack.id);
                  } else {
                    void addTrackToPlaylist(pl.id, playlistPickerTrack);
                  }
                }}
                className="flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-left transition-colors hover:bg-white/[0.07]"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-zinc-800 text-zinc-400">
                    <Music2 className="h-4 w-4" />
                  </div>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-white">{pl.name}</p>
                    <p className="text-xs text-zinc-500">{pl.trackIds.length} tracks</p>
                  </div>
                </div>
                <div
                  className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full border ${
                    included
                      ? 'border-[#1ed760] bg-[#1ed760] text-black'
                      : 'border-zinc-600 text-transparent'
                  }`}
                >
                  <Check className="h-3.5 w-3.5" />
                </div>
              </button>
            );
          })}
          {playlists.length === 0 && (
            <p className="py-6 text-center text-xs text-zinc-500">
              No playlists yet. Create one right above.
            </p>
          )}
        </div>
      </div>
    </div>
  );
};

export const ImportProgressBanner: React.FC = () => {
  const { importProgress } = useSpotizy();
  if (!importProgress) return null;

  const pct = Math.round((importProgress.current / importProgress.total) * 100);

  return (
    <div className="fixed left-1/2 top-4 z-[70] w-[92%] max-w-sm -translate-x-1/2 rounded-2xl border border-[#1ed760]/30 bg-[#141916]/95 p-4 shadow-2xl backdrop-blur-xl animate-fade-in">
      <div className="flex items-center gap-3">
        <Loader2 className="h-5 w-5 shrink-0 animate-spin text-[#1ed760]" />
        <div className="min-w-0 flex-1">
          <p className="text-sm font-semibold text-white">
            Importing {importProgress.current} of {importProgress.total}…
          </p>
          <p className="truncate text-xs text-zinc-400">{importProgress.fileName}</p>
        </div>
        <span className="text-xs font-bold tabular-nums text-[#1ed760]">{pct}%</span>
      </div>
      <div className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-white/10">
        <div
          className="h-full bg-[#1ed760] transition-all duration-200"
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  );
};

export const ToastContainer: React.FC = () => {
  const { toasts, dismissToast } = useSpotizy();
  if (toasts.length === 0) return null;

  return (
    <div className="pointer-events-none fixed bottom-28 left-1/2 z-[75] flex w-[92%] max-w-md -translate-x-1/2 flex-col gap-2 md:bottom-24">
      {toasts.map((toast) => {
        const toneIcon =
          toast.tone === 'success' ? (
            <CheckCircle2 className="h-4 w-4 shrink-0 text-[#1ed760]" />
          ) : toast.tone === 'warning' || toast.tone === 'error' ? (
            <AlertTriangle
              className={`h-4 w-4 shrink-0 ${
                toast.tone === 'error' ? 'text-rose-400' : 'text-amber-300'
              }`}
            />
          ) : null;

        return (
          <div
            key={toast.id}
            onClick={() => dismissToast(toast.id)}
            className="pointer-events-auto flex items-center gap-2.5 rounded-xl border border-white/10 bg-[#1a1a22]/95 px-4 py-3 text-sm font-medium text-white shadow-2xl shadow-black/60 backdrop-blur-xl animate-fade-in cursor-pointer"
          >
            {toneIcon}
            <span className="flex-1">{toast.text}</span>
          </div>
        );
      })}
    </div>
  );
};

export const GlobalDropOverlay: React.FC<{ active: boolean }> = ({ active }) => {
  if (!active) return null;
  return (
    <div className="pointer-events-none fixed inset-0 z-[80] flex items-center justify-center bg-black/75 p-6 backdrop-blur-md">
      <div className="flex flex-col items-center gap-3 rounded-3xl border-2 border-dashed border-[#1ed760] bg-[#0f1712]/90 px-12 py-14 text-center shadow-2xl">
        <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-[#1ed760]/15 text-[#1ed760]">
          <UploadCloud className="h-8 w-8" />
        </div>
        <h3 className="text-xl font-bold text-white">Drop audio files to import</h3>
        <p className="text-sm text-zinc-400">
          Supports MP3, FLAC, M4A, WAV &amp; OGG • Stored 100% offline on this device
        </p>
      </div>
    </div>
  );
};
