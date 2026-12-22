# Spotifi

A **zero-cost, no-auth, ad-free, offline-first** Spotify-inspired music player web app (PWA) designed to be wrapped into an Android APK with **Capacitor**.

## Key Features
- **Unified `Track` Contract:** Starter catalog tracks, imported local files (`.mp3`, `.flac`, `.m4a`, `.wav`, `.ogg`), and optional Audius open indie streams all flow through the exact same queue, shuffle, playlist, and player engine.
- **True Fisher-Yates Shuffle:** Never repeats a song until the entire queue finishes. Toggling shuffle ON pins the current song at index `0` so playback never interrupts. Toggling shuffle OFF restores original queue order at the current track.
- **100% Offline Local Import:** Multi-file picker + desktop drag-and-drop with client-side ID3/MP4/FLAC/OGG tag parsing (`music-metadata`), embedded cover art extraction, deterministic SVG fallback artwork, duplicate fingerprinting, and IndexedDB blob storage (`idb`).
- **Full Library & Playlists:** Liked Songs auto-playlist, create/rename/delete/reorder playlists, reorder/remove tracks inside playlists, instant client-side search, and JSON metadata backup export/import.
- **Optional Open-Catalog Discover Tab:** Stream independent artists via the free, no-key Audius REST API with graceful offline fallback.
- **Mobile-First & Capacitor-Ready:** Safe-area insets (`env(safe-area-inset-*)`), `navigator.mediaSession` lock-screen metadata & controls, PWA `manifest.json`, offline service worker (`public/sw.js`), and pre-configured `capacitor.config.ts`.

---

## Project Structure
```text
src/
  components/   # CoverArt, TrackRow, PlaylistCard, Sidebar, BottomNav, MiniPlayer, FullPlayer, QueuePanel, Modals
  context/      # SpotifiContext (unified library + player state provider)
  hooks/        # usePlayer, useLibrary, useMediaSession, useOnlineStatus
  pages/        # Home, Search, Library, PlaylistDetail, Discover, Settings
  services/     # playerEngine, storageService (IndexedDB), metadataParser, audiusService
  types/        # music.ts
  utils/        # shuffle.ts (Fisher-Yates), formatTime.ts, coverFallback.ts
public/
  icons/        # icon.svg, icon-192.png, icon-512.png
  starter/      # catalog.json, audio/*.wav, covers/*.svg (100% offline starter tracks)
  manifest.json # PWA manifest
  sw.js         # Offline-first service worker
capacitor.config.ts
```

---

## 1. Run Locally
```bash
npm install
npm run dev
```
Open `http://localhost:5173` in your browser.

To regenerate the offline starter audio tracks, SVG covers, and PWA icons:
```bash
npm run generate:starter
```

---

## 2. Build Production Bundle
```bash
npm run typecheck
npm run build
npm run preview
```
The production static bundle is output to `dist/`.

---

## 3. Wrap with Capacitor & Build Android APK

> Prerequisites: Node.js 18+, Android Studio (with Android SDK & Java 17/21 installed).

### Install Capacitor & add Android platform
```bash
npm install @capacitor/core
npm install -D @capacitor/cli @capacitor/android
npx cap add android
```

### Sync the web build into Android
```bash
npm run build
npx cap sync android
```

### Build a Debug APK from the command line
```bash
cd android
./gradlew assembleDebug
```
On Windows PowerShell:
```powershell
cd android
.\gradlew.bat assembleDebug
```
Your installable APK will be generated at:
`android/app/build/outputs/apk/debug/app-debug.apk`

### Or open in Android Studio (for device testing & signed release APK)
```bash
npx cap open android
```
In Android Studio: **Build → Generate Signed Bundle / APK → APK**.
