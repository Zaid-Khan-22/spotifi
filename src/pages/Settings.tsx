import React, { useRef } from 'react';
import {
  Download,
  HardDrive,
  History,
  ShieldCheck,
  Smartphone,
  Trash2,
  Upload,
} from 'lucide-react';
import { useSpotizy } from '../context/SpotizyContext';
import { formatBytes } from '../utils/formatTime';

export const Settings: React.FC = () => {
  const {
    storageStats,
    settings,
    updateSettings,
    clearAllLocalTracks,
    clearHistory,
    exportBackup,
    importBackupFile,
    refreshStorageStats,
  } = useSpotizy();

  const backupInputRef = useRef<HTMLInputElement | null>(null);

  const handleClearLocal = () => {
    if (
      window.confirm(
        `Remove all ${storageStats.localTrackCount} imported local audio files from this device's IndexedDB storage? This cannot be undone.`
      )
    ) {
      void clearAllLocalTracks();
    }
  };

  return (
    <div className="mx-auto max-w-2xl space-y-6 pb-8 animate-fade-in">
      <div>
        <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white">
          Settings &amp; Storage
        </h1>
        <p className="mt-1 text-xs sm:text-sm text-zinc-400">
          All audio files, playlists, and preferences live locally on your device. No servers or accounts.
        </p>
      </div>

      {/* Storage Overview */}
      <section className="space-y-4 rounded-2xl border border-white/[0.06] bg-[#131318] p-5">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <HardDrive className="h-5 w-5 text-[#1ed760]" />
            <h2 className="text-base font-bold text-white">Local Storage Usage</h2>
          </div>
          <button
            type="button"
            onClick={() => void refreshStorageStats()}
            className="text-xs font-semibold text-zinc-400 hover:text-white"
          >
            Refresh
          </button>
        </div>

        <div className="grid grid-cols-3 gap-3 text-center">
          <div className="rounded-xl bg-white/[0.04] p-3">
            <p className="text-lg font-extrabold text-white">{storageStats.localTrackCount}</p>
            <p className="text-[11px] text-zinc-400">Local Files</p>
          </div>
          <div className="rounded-xl bg-white/[0.04] p-3">
            <p className="text-lg font-extrabold text-white">
              {formatBytes(storageStats.audioBytes)}
            </p>
            <p className="text-[11px] text-zinc-400">Audio Blobs</p>
          </div>
          <div className="rounded-xl bg-white/[0.04] p-3">
            <p className="text-lg font-extrabold text-white">
              {formatBytes(storageStats.coverBytes)}
            </p>
            <p className="text-[11px] text-zinc-400">Cover Art</p>
          </div>
        </div>

        {storageStats.quotaBytes && storageStats.quotaBytes > 0 && (
          <div className="space-y-1.5">
            <div className="flex justify-between text-xs text-zinc-400">
              <span>Total Spotifi data: {formatBytes(storageStats.totalBytes)}</span>
              <span>Available quota: {formatBytes(storageStats.quotaBytes)}</span>
            </div>
            <div className="h-2 w-full overflow-hidden rounded-full bg-white/10">
              <div
                className="h-full rounded-full bg-[#1ed760]"
                style={{
                  width: `${Math.min(
                    100,
                    Math.max(storageStats.totalBytes > 0 ? 2 : 0, (storageStats.totalBytes / storageStats.quotaBytes) * 100)
                  )}%`,
                }}
              />
            </div>
          </div>
        )}
      </section>

      {/* Preferences */}
      <section className="divide-y divide-white/[0.06] rounded-2xl border border-white/[0.06] bg-[#131318]">
        <label className="flex cursor-pointer items-center justify-between gap-4 p-5">
          <div>
            <p className="text-sm font-semibold text-white">Restore last track on startup</p>
            <p className="text-xs text-zinc-400">
              Remember your last song, position, shuffle, and volume across app reloads
            </p>
          </div>
          <input
            type="checkbox"
            checked={settings.autoResume}
            onChange={(e) => void updateSettings({ autoResume: e.target.checked })}
            className="h-5 w-5 accent-[#1ed760]"
          />
        </label>

        <label className="flex cursor-pointer items-center justify-between gap-4 p-5">
          <div>
            <p className="text-sm font-semibold text-white">Skip duplicate audio imports</p>
            <p className="text-xs text-zinc-400">
              Fingerprint files by name, size &amp; partial hash to prevent duplicate storage
            </p>
          </div>
          <input
            type="checkbox"
            checked={settings.skipDuplicates}
            onChange={(e) => void updateSettings({ skipDuplicates: e.target.checked })}
            className="h-5 w-5 accent-[#1ed760]"
          />
        </label>
      </section>

      {/* Backup & Restore */}
      <section className="space-y-3 rounded-2xl border border-white/[0.06] bg-[#131318] p-5">
        <div>
          <h2 className="text-base font-bold text-white">Playlist &amp; Library Backup</h2>
          <p className="text-xs text-zinc-400">
            Export playlists, liked songs, and settings as a lightweight JSON file (excludes raw MP3 blobs).
          </p>
        </div>
        <div className="flex flex-wrap gap-2.5">
          <button
            type="button"
            onClick={() => void exportBackup()}
            className="flex h-10 items-center gap-2 rounded-full bg-white/[0.08] px-4 text-xs font-semibold text-white hover:bg-white/[0.14]"
          >
            <Download className="h-4 w-4 text-[#1ed760]" />
            Export JSON Backup
          </button>
          <button
            type="button"
            onClick={() => backupInputRef.current?.click()}
            className="flex h-10 items-center gap-2 rounded-full bg-white/[0.08] px-4 text-xs font-semibold text-white hover:bg-white/[0.14]"
          >
            <Upload className="h-4 w-4 text-sky-400" />
            Import Backup
          </button>
          <input
            ref={backupInputRef}
            type="file"
            accept="application/json,.json"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) void importBackupFile(file);
              e.target.value = '';
            }}
          />
        </div>
      </section>

      {/* Data Cleanup */}
      <section className="space-y-3 rounded-2xl border border-rose-500/15 bg-[#131318] p-5">
        <h2 className="text-base font-bold text-white">Manage Local Data</h2>
        <div className="flex flex-wrap gap-2.5">
          <button
            type="button"
            onClick={() => void clearHistory()}
            className="flex h-10 items-center gap-2 rounded-full border border-white/10 bg-white/[0.05] px-4 text-xs font-semibold text-zinc-200 hover:bg-white/[0.1]"
          >
            <History className="h-4 w-4" />
            Clear Playback History
          </button>
          <button
            type="button"
            disabled={storageStats.localTrackCount === 0}
            onClick={handleClearLocal}
            className="flex h-10 items-center gap-2 rounded-full border border-rose-500/30 bg-rose-500/10 px-4 text-xs font-semibold text-rose-300 hover:bg-rose-500/20 disabled:opacity-40"
          >
            <Trash2 className="h-4 w-4" />
            Delete All Local Files
          </button>
        </div>
      </section>

      {/* Capacitor / Privacy Info */}
      <section className="grid gap-3 sm:grid-cols-2">
        <div className="rounded-2xl border border-white/[0.06] bg-[#131318] p-4">
          <ShieldCheck className="h-5 w-5 text-[#1ed760] mb-2" />
          <p className="text-sm font-bold text-white">Zero Telemetry</p>
          <p className="mt-1 text-xs text-zinc-400">
            No logins, no analytics, no ads. Your music stays private inside browser IndexedDB.
          </p>
        </div>
        <div className="rounded-2xl border border-white/[0.06] bg-[#131318] p-4">
          <Smartphone className="h-5 w-5 text-sky-400 mb-2" />
          <p className="text-sm font-bold text-white">Capacitor Android Ready</p>
          <p className="mt-1 text-xs text-zinc-400">
            Includes safe-area insets, MediaSession lock-screen controls, PWA manifest, and{' '}
            <code className="text-zinc-300">capacitor.config.ts</code>.
          </p>
        </div>
      </section>
    </div>
  );
};
