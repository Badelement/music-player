import { create } from 'zustand';

const LYRICS_STORAGE_KEY = 'music-player:lyrics';

type LyricsMap = Record<string, string>;

interface LyricsState {
  lyricsByTrackId: LyricsMap;
  isHydrated: boolean;
  hydrate: () => void;
  setLyrics: (trackId: string, lyrics: string) => void;
  removeLyrics: (trackId: string) => void;
}

const loadLyrics = (): LyricsMap => {
  if (typeof window === 'undefined') {
    return {};
  }

  try {
    const raw = window.localStorage.getItem(LYRICS_STORAGE_KEY);

    if (!raw) {
      return {};
    }

    const parsed = JSON.parse(raw) as unknown;

    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      return {};
    }

    return Object.entries(parsed).reduce<LyricsMap>((acc, [trackId, lyrics]) => {
      if (typeof lyrics === 'string') {
        acc[trackId] = lyrics;
      }
      return acc;
    }, {});
  } catch {
    return {};
  }
};

const persistLyrics = (lyricsByTrackId: LyricsMap) => {
  if (typeof window === 'undefined') {
    return;
  }

  window.localStorage.setItem(LYRICS_STORAGE_KEY, JSON.stringify(lyricsByTrackId));
};

export const useLyricsStore = create<LyricsState>((set, get) => ({
  lyricsByTrackId: {},
  isHydrated: false,

  hydrate: () => {
    if (get().isHydrated) {
      return;
    }

    set({
      lyricsByTrackId: loadLyrics(),
      isHydrated: true,
    });
  },

  setLyrics: (trackId, lyrics) => {
    const trimmedLyrics = lyrics.trim();
    const nextLyrics = {
      ...get().lyricsByTrackId,
    };

    if (trimmedLyrics) {
      nextLyrics[trackId] = trimmedLyrics;
    } else {
      delete nextLyrics[trackId];
    }

    persistLyrics(nextLyrics);
    set({ lyricsByTrackId: nextLyrics });
  },

  removeLyrics: (trackId) => {
    const nextLyrics = { ...get().lyricsByTrackId };
    delete nextLyrics[trackId];
    persistLyrics(nextLyrics);
    set({ lyricsByTrackId: nextLyrics });
  },
}));
