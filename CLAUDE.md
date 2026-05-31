@AGENTS.md

# Music Player — Codebase Guide for AI Assistants

## Project Overview

**Sonic Player** is a web-first, minimalist local audio player. It runs entirely in the browser — no backend, no server-side API routes. Users upload audio files, which are stored in IndexedDB as Blobs; metadata is extracted client-side via `jsmediatags`. The app is intentionally offline-capable.

**Current phase:** Web MVP (core features complete). Planned but not yet built: audio visualization, online music integration, cloud sync.

---

## Tech Stack

| Layer | Technology |
|---|---|
| Framework | Next.js 16.2.4 (App Router, Turbopack) |
| UI | React 19.2.4 |
| Language | TypeScript 5 (strict mode) |
| State | Zustand 5 |
| Styling | Tailwind CSS 4 |
| Audio | Web Audio API (`AudioContext`, `BiquadFilterNode`) |
| Persistence | IndexedDB (audio files + metadata), `localStorage` (session + lyrics) |
| Metadata | jsmediatags (lazy-loaded) |
| Drag & Drop | @dnd-kit/core + @dnd-kit/sortable |
| Icons | Lucide React |
| Accessible primitives | Radix UI (Slider, DropdownMenu) |

---

## Development Commands

```bash
npm run dev      # Start dev server (Turbopack)
npm run build    # Production build
npm run start    # Serve production build
npm run lint     # ESLint check
```

> `node_modules` must be installed first: `npm install`

There is **no test runner** configured. Lint is the only automated check.

---

## Directory Structure

```
music-player/
├── app/                    # Next.js App Router root
│   ├── layout.tsx          # Root HTML layout + metadata
│   ├── page.tsx            # Single-page shell (Home)
│   └── globals.css         # Tailwind import + CSS variables + scrollbar
├── src/
│   ├── components/
│   │   ├── Player/
│   │   │   ├── PlayerControls.tsx   # Main playback UI (~995 lines)
│   │   │   └── EqualizerPanel.tsx   # 10-band EQ + 9 presets
│   │   ├── Library/
│   │   │   └── TrackList.tsx        # Search, sort, drag-drop track list
│   │   ├── Playlist/
│   │   │   └── PlaylistPanel.tsx    # Sidebar: playlist CRUD + selection
│   │   ├── Upload/
│   │   │   └── FileUpload.tsx       # Drag-drop + click file upload zone
│   │   ├── TrackArtwork.tsx         # Album art display
│   │   └── AppFeedback.tsx          # Toast notifications + confirm dialog
│   ├── services/
│   │   ├── AudioService.ts          # Web Audio API wrapper
│   │   ├── FileService.ts           # Audio metadata parsing
│   │   └── StorageService.ts        # IndexedDB CRUD
│   ├── stores/
│   │   ├── playerStore.ts           # Playback state
│   │   ├── libraryStore.ts          # Track library state
│   │   ├── playlistStore.ts         # Playlist state
│   │   ├── uiStore.ts               # Toast / confirm dialog state
│   │   └── lyricsStore.ts           # Lyrics persistence
│   ├── types/
│   │   ├── index.ts                 # Track, Playlist, RepeatMode types
│   │   └── jsmediatags-browser.d.ts # Module type shim
│   └── lib/
│       ├── playbackSession.ts       # localStorage session save/restore
│       └── lyrics.ts                # LRC / plain-text lyrics parser
├── docs/
│   ├── design.md                    # Product design doc (Chinese)
│   └── status.md                    # Feature completion status (Chinese)
├── public/                          # Static assets
├── AGENTS.md                        # Next.js 16 agent rules
├── CLAUDE.md                        # This file
├── next.config.ts
├── tsconfig.json
└── package.json
```

---

## Architecture & Data Flow

This is a **client-only** app. All logic lives in the browser.

```
UI Components
    ↕ (React state via hooks)
Zustand Stores
    ↕ (imperative calls)
Services (AudioService, FileService, StorageService)
    ↕ (browser APIs)
Web Audio API / IndexedDB / File API / localStorage
```

### Key invariant

Audio files are stored as Blobs in IndexedDB. On load, `libraryStore` retrieves file Blobs and creates `blob:` URLs. These URLs are passed to `AudioService` for playback. Never store raw `File` objects beyond the upload handler — convert to Blob and persist via `StorageService`.

---

## Zustand Stores

Each store lives in `src/stores/`. Access them with the standard Zustand `useStore` hook pattern.

### `playerStore.ts`
Playback state: `currentTrack`, `isPlaying`, `currentTime`, `duration`, `volume`, `isMuted`, `queue`, `queueIndex`, `shuffle`, `repeatMode` (`'off' | 'all' | 'one'`), `playbackRate`, `equalizerBands`.

Key actions: `setQueue`, `playNext`, `playPrevious`, `removeTrackFromQueue`, `setCurrentTime`, `setVolume`, `toggleShuffle`, `cycleRepeatMode`, `setEqualizerBands`.

### `libraryStore.ts`
Track library: `tracks: Track[]`. Handles lazy-loading of `FileService` (avoids SSR issues). Manages Blob → URL conversion on startup.

Key actions: `loadTracks`, `addTrack`, `deleteTrack`.

### `playlistStore.ts`
Playlists: `playlists: Playlist[]`, `currentPlaylistId`. Track IDs are stored by reference — the actual `Track` objects live in `libraryStore`.

Key actions: `createPlaylist`, `deletePlaylist`, `renamePlaylist`, `addTrackToPlaylist`, `removeTrackFromPlaylist`, `reorderTracks`.

### `uiStore.ts`
Toast notifications and confirm dialogs. `showToast(message, type)` accepts `'info' | 'success' | 'error'`. Confirm dialogs are promise-based via `requestConfirm` / `resolveConfirm`.

### `lyricsStore.ts`
Persists lyrics to `localStorage` keyed by track ID. Supports LRC format and plain text.

---

## Services

### `AudioService.ts`
Singleton-like class wrapping `HTMLAudioElement` + `AudioContext`. Builds a chain of 10 `BiquadFilterNode`s for EQ. Must be instantiated only in the browser — guard with `typeof window !== 'undefined'` or lazy-load.

EQ bands: `[32, 64, 125, 250, 500, 1000, 2000, 4000, 8000, 16000]` Hz.

### `FileService.ts`
Parses audio metadata using `jsmediatags` (loaded lazily via dynamic import). Extracts title, artist, album, duration, cover art (as data URL), and embedded lyrics. Validates MIME type: `audio/mpeg`, `audio/wav`, `audio/ogg`, `audio/mp4`.

### `StorageService.ts`
IndexedDB wrapper. Database: `MusicPlayerDB` v1. Object stores:
- `tracks` — serialized `Track` metadata objects
- `playlists` — serialized `Playlist` objects
- `files` — audio Blobs (keyed by track ID)

---

## Core Types (`src/types/index.ts`)

```ts
interface Track {
  id: string;
  title: string;
  artist: string;
  album: string;
  duration: number;       // seconds
  fileUrl: string;        // blob: URL at runtime
  coverUrl?: string;      // data URL or blob: URL
  addedAt: number;        // Date.now() timestamp
}

interface Playlist {
  id: string;
  name: string;
  trackIds: string[];
  createdAt: number;
  updatedAt: number;
}

type RepeatMode = 'off' | 'all' | 'one';
```

---

## Styling Conventions

Tailwind CSS 4 with a **dark theme only**. Global CSS variables are defined in `app/globals.css`:

| Variable | Usage |
|---|---|
| `--background` | Page background (`#0a0a0a`) |
| `--foreground` | Primary text |
| `--surface` | Card / panel backgrounds |
| `--border` | Dividers (`#2a2a2a`) |
| `--accent` | Highlight color |

- Use Tailwind utility classes throughout. Avoid inline styles except for dynamic values (e.g., progress bar widths).
- Interactive elements get `transition-all duration-150`.
- Focus states use `focus-visible:outline` with the accent color.
- Rounded corners: prefer `rounded-lg` or `rounded-2xl`.
- No CSS Modules — all styling is via Tailwind classes or global CSS variables.

---

## Component Conventions

- **Client components only** — this is a browser-only app. Every component that uses hooks, browser APIs, or event handlers must have `'use client'` at the top.
- `app/layout.tsx` and `app/page.tsx` are the only Server Components.
- Components do not fetch data from external APIs. All data comes from Zustand stores.
- `PlayerControls.tsx` is the most complex component; it owns the `AudioService` instance and bridges it to `playerStore`. Do not move `AudioService` calls into stores — they must remain in the component layer to avoid SSR issues.
- `AppFeedback.tsx` renders toasts and confirm dialogs globally; it is mounted once in `app/page.tsx`.

---

## Keyboard Shortcuts (implemented in `PlayerControls.tsx`)

| Key | Action |
|---|---|
| `Space` | Play / Pause |
| `←` / `→` | Previous / Next track |
| `↑` / `↓` | Volume up / down |
| `M` | Mute / Unmute |

---

## Session Persistence (`src/lib/playbackSession.ts`)

On mount, `PlayerControls` calls `loadPlaybackSession()` to restore: queue, current track index, volume, playback rate, EQ bands, shuffle, and repeat mode. On relevant state changes, it calls `savePlaybackSession()`.

Storage key: `playback-session` in `localStorage`.

---

## Known Constraints

- **No SSR for services:** `AudioService`, `FileService`, and `StorageService` all use browser APIs. Never import them at module top-level in Server Components. Use dynamic `import()` or check `typeof window !== 'undefined'`.
- **Blob URL lifecycle:** Blob URLs created via `URL.createObjectURL` must be revoked when a track is deleted to avoid memory leaks. `libraryStore.deleteTrack` handles this.
- **jsmediatags:** Loaded lazily because it has large bundle size and is not needed until file upload. Do not add it to top-level imports.
- **No API routes:** There are no Next.js Route Handlers (`app/api/`). Do not add server-side logic.
- **IndexedDB is async:** All `StorageService` methods return Promises. Store actions that call them must be `async` and handle errors with `uiStore.showToast`.

---

## Feature Status

| Feature | Status |
|---|---|
| Local file upload & metadata extraction | Complete |
| Playback controls (play, pause, seek, volume, rate) | Complete |
| Shuffle & repeat modes | Complete |
| 10-band equalizer with presets | Complete |
| Playlist CRUD | Complete |
| Drag-drop track reordering | Complete |
| LRC / plain-text lyrics display | Complete |
| Playlist rename UI | Partial |
| Audio visualization | Not started |
| Online music streaming | Not started |
| Cloud sync | Not started |
| Tests | Not started |
