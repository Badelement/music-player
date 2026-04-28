import { create } from 'zustand';
import { Track, RepeatMode } from '../types';
import { EQ_BANDS } from '@/services/AudioService';

interface PlayerState {
  currentTrack: Track | null;
  isPlaying: boolean;
  currentTime: number;
  volume: number;
  isShuffle: boolean;
  repeatMode: RepeatMode;
  queue: Track[];
  queueIndex: number;
  history: number[];
  playbackRate: number;
  equalizerBands: number[];

  setCurrentTrack: (track: Track) => void;
  setIsPlaying: (isPlaying: boolean) => void;
  setCurrentTime: (time: number) => void;
  setVolume: (volume: number) => void;
  toggleShuffle: () => void;
  setRepeatMode: (mode: RepeatMode) => void;
  setQueue: (tracks: Track[], startIndex?: number) => void;
  restoreSession: (session: {
    queue: Track[];
    queueIndex: number;
    currentTime: number;
    volume: number;
    isShuffle: boolean;
    repeatMode: RepeatMode;
    isPlaying: boolean;
    playbackRate?: number;
    equalizerBands?: number[];
  }) => void;
  removeTrack: (id: string) => void;
  playNext: () => void;
  playPrevious: () => void;
  setPlaybackRate: (rate: number) => void;
  setEqualizerBand: (bandIndex: number, gain: number) => void;
  setEqualizerBands: (gains: number[]) => void;
  resetEqualizer: () => void;
}

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

const getRandomIndex = (length: number, currentIndex: number) => {
  if (length <= 1) {
    return currentIndex;
  }

  let nextIndex = currentIndex;

  while (nextIndex === currentIndex) {
    nextIndex = Math.floor(Math.random() * length);
  }

  return nextIndex;
};

const adjustHistory = (history: number[], removedIndex: number) =>
  history
    .filter((index) => index !== removedIndex)
    .map((index) => (index > removedIndex ? index - 1 : index));

export const usePlayerStore = create<PlayerState>((set, get) => ({
  currentTrack: null,
  isPlaying: false,
  currentTime: 0,
  volume: 1,
  isShuffle: false,
  repeatMode: 'off',
  queue: [],
  queueIndex: -1,
  history: [],
  playbackRate: 1,
  equalizerBands: new Array(EQ_BANDS.length).fill(0),

  setCurrentTrack: (track) => {
    const { queue, history } = get();
    const queueIndex = queue.findIndex((queueTrack) => queueTrack.id === track.id);

    set({
      currentTrack: track,
      currentTime: 0,
      queueIndex,
      history: queueIndex >= 0 ? [...history.filter((index) => index !== queueIndex), queueIndex] : history,
    });
  },
  setIsPlaying: (isPlaying) => set({ isPlaying }),
  setCurrentTime: (time) => set({ currentTime: time }),
  setVolume: (volume) => set({ volume }),
  toggleShuffle: () => set((state) => ({ isShuffle: !state.isShuffle })),
  setRepeatMode: (mode) => set({ repeatMode: mode }),
  setQueue: (tracks, startIndex = 0) => {
    if (tracks.length === 0) {
      set({ queue: [], queueIndex: -1, currentTrack: null, currentTime: 0, history: [] });
      return;
    }

    const queueIndex = Math.min(Math.max(startIndex, 0), tracks.length - 1);
    set({
      queue: tracks,
      queueIndex,
      currentTrack: tracks[queueIndex],
      currentTime: 0,
      history: [queueIndex],
    });
  },
  restoreSession: ({ queue, queueIndex, currentTime, volume, isShuffle, repeatMode, isPlaying, playbackRate, equalizerBands }) => {
    const hasQueue = queue.length > 0;
    const normalizedQueueIndex = hasQueue ? clamp(queueIndex, 0, queue.length - 1) : -1;

    set({
      queue,
      queueIndex: normalizedQueueIndex,
      currentTrack: normalizedQueueIndex >= 0 ? queue[normalizedQueueIndex] : null,
      currentTime: normalizedQueueIndex >= 0 ? Math.max(0, currentTime) : 0,
      volume: clamp(volume, 0, 1),
      isShuffle,
      repeatMode,
      isPlaying: normalizedQueueIndex >= 0 ? isPlaying : false,
      history: normalizedQueueIndex >= 0 ? [normalizedQueueIndex] : [],
      playbackRate: playbackRate ? clamp(playbackRate, 0.25, 2) : 1,
      equalizerBands: equalizerBands && equalizerBands.length === EQ_BANDS.length
        ? equalizerBands.map(gain => clamp(gain, -12, 12))
        : new Array(EQ_BANDS.length).fill(0),
    });
  },

  removeTrack: (id) => {
    const { queue, queueIndex, currentTrack, history } = get();
    const removedIndex = queue.findIndex((track) => track.id === id);

    if (removedIndex === -1) {
      if (currentTrack?.id === id) {
        set({ currentTrack: null, isPlaying: false, currentTime: 0, queueIndex: -1, history: [] });
      }
      return;
    }

    const nextQueue = queue.filter((track) => track.id !== id);
    const nextHistory = adjustHistory(history, removedIndex);

    if (nextQueue.length === 0) {
      set({
        queue: [],
        queueIndex: -1,
        currentTrack: null,
        isPlaying: false,
        currentTime: 0,
        history: [],
      });
      return;
    }

    if (currentTrack?.id === id) {
      const nextIndex = Math.min(removedIndex, nextQueue.length - 1);
      set({
        queue: nextQueue,
        queueIndex: nextIndex,
        currentTrack: nextQueue[nextIndex],
        currentTime: 0,
        history: nextHistory.length > 0 ? nextHistory : [nextIndex],
      });
      return;
    }

    const nextQueueIndex = queueIndex > removedIndex ? queueIndex - 1 : queueIndex;

    set({
      queue: nextQueue,
      queueIndex: nextQueueIndex,
      currentTrack,
      history: nextHistory,
    });
  },

  playNext: () => {
    const { queue, queueIndex, repeatMode, isShuffle, history } = get();
    if (queue.length === 0) return;

    if (queueIndex < 0) {
      set({ queueIndex: 0, currentTrack: queue[0], currentTime: 0, history: [0] });
      return;
    }

    let nextIndex = queueIndex;

    if (isShuffle) {
      nextIndex = getRandomIndex(queue.length, queueIndex);
    } else {
      nextIndex = queueIndex + 1;

      if (nextIndex >= queue.length) {
        if (repeatMode === 'all') {
          nextIndex = 0;
        } else {
          return;
        }
      }
    }

    set({
      queueIndex: nextIndex,
      currentTrack: queue[nextIndex],
      currentTime: 0,
      history: [...history, nextIndex],
    });
  },

  playPrevious: () => {
    const { queue, queueIndex, history, isShuffle } = get();
    if (queue.length === 0) return;

    if (history.length > 1) {
      const nextHistory = history.slice(0, -1);
      const prevIndex = nextHistory[nextHistory.length - 1];

      set({
        queueIndex: prevIndex,
        currentTrack: queue[prevIndex],
        currentTime: 0,
        history: nextHistory,
      });
      return;
    }

    if (isShuffle && queueIndex >= 0) {
      return;
    }

    let prevIndex = queueIndex - 1;

    if (queueIndex < 0) {
      prevIndex = queue.length - 1;
    } else if (prevIndex < 0) {
      prevIndex = queue.length - 1;
    }

    set({
      queueIndex: prevIndex,
      currentTrack: queue[prevIndex],
      currentTime: 0,
      history: [prevIndex],
    });
  },

  setPlaybackRate: (rate) => set({ playbackRate: clamp(rate, 0.25, 2) }),

  setEqualizerBand: (bandIndex, gain) => {
    const { equalizerBands } = get();
    if (bandIndex >= 0 && bandIndex < equalizerBands.length) {
      const newBands = [...equalizerBands];
      newBands[bandIndex] = clamp(gain, -12, 12);
      set({ equalizerBands: newBands });
    }
  },

  setEqualizerBands: (gains) => {
    if (gains.length === EQ_BANDS.length) {
      set({ equalizerBands: gains.map(gain => clamp(gain, -12, 12)) });
    }
  },

  resetEqualizer: () => set({ equalizerBands: new Array(EQ_BANDS.length).fill(0) }),
}));
