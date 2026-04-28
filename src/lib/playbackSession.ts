import type { RepeatMode } from '@/types';

const PLAYBACK_SESSION_STORAGE_KEY = 'music-player:playback-session';

export interface PlaybackSessionSnapshot {
  currentTrackId: string | null;
  queueTrackIds: string[];
  queueIndex: number;
  currentTime: number;
  volume: number;
  isShuffle: boolean;
  repeatMode: RepeatMode;
  isPlaying: boolean;
  playbackRate?: number;
  equalizerBands?: number[];
}

const isRepeatMode = (value: unknown): value is RepeatMode =>
  value === 'off' || value === 'all' || value === 'one';

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

const isBrowser = () => typeof window !== 'undefined' && typeof window.localStorage !== 'undefined';

export const loadPlaybackSession = (): PlaybackSessionSnapshot | null => {
  if (!isBrowser()) {
    return null;
  }

  try {
    const raw = window.localStorage.getItem(PLAYBACK_SESSION_STORAGE_KEY);

    if (!raw) {
      return null;
    }

    const parsed = JSON.parse(raw) as Partial<PlaybackSessionSnapshot>;

    const queueIndex = typeof parsed.queueIndex === 'number' && Number.isInteger(parsed.queueIndex)
      ? parsed.queueIndex
      : -1;

    return {
      currentTrackId: typeof parsed.currentTrackId === 'string' ? parsed.currentTrackId : null,
      queueTrackIds: Array.isArray(parsed.queueTrackIds)
        ? parsed.queueTrackIds.filter((trackId): trackId is string => typeof trackId === 'string')
        : [],
      queueIndex,
      currentTime: typeof parsed.currentTime === 'number' && Number.isFinite(parsed.currentTime)
        ? Math.max(0, parsed.currentTime)
        : 0,
      volume: typeof parsed.volume === 'number' && Number.isFinite(parsed.volume)
        ? clamp(parsed.volume, 0, 1)
        : 1,
      isShuffle: Boolean(parsed.isShuffle),
      repeatMode: isRepeatMode(parsed.repeatMode) ? parsed.repeatMode : 'off',
      isPlaying: Boolean(parsed.isPlaying),
      playbackRate: typeof parsed.playbackRate === 'number' && Number.isFinite(parsed.playbackRate)
        ? clamp(parsed.playbackRate, 0.25, 2)
        : 1,
      equalizerBands: Array.isArray(parsed.equalizerBands)
        ? parsed.equalizerBands.filter((gain): gain is number => typeof gain === 'number' && Number.isFinite(gain))
        : undefined,
    };
  } catch {
    return null;
  }
};

export const savePlaybackSession = (snapshot: PlaybackSessionSnapshot) => {
  if (!isBrowser()) {
    return;
  }

  window.localStorage.setItem(PLAYBACK_SESSION_STORAGE_KEY, JSON.stringify(snapshot));
};
