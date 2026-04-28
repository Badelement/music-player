'use client';

import TrackArtwork from '@/components/TrackArtwork';
import { getActiveLyricIndex, parseLyrics } from '@/lib/lyrics';
import { loadPlaybackSession, savePlaybackSession } from '@/lib/playbackSession';
import { useLibraryStore } from '@/stores/libraryStore';
import { useLyricsStore } from '@/stores/lyricsStore';
import { usePlayerStore } from '@/stores/playerStore';
import type { Track } from '@/types';
import { FileText, ListMusic, Pause, Play, Repeat, Repeat1, Shuffle, SkipBack, SkipForward, Volume1, Volume2, VolumeX, X, Sliders, Gauge } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { audioService } from '@/services/AudioService';
import EqualizerPanel from './EqualizerPanel';

const getArtworkType = (coverUrl?: string) => {
  if (!coverUrl) {
    return undefined;
  }

  const match = coverUrl.match(/^data:(.*?);/);
  return match?.[1];
};

export default function PlayerControls() {
  const { tracks, isLoading: isLibraryLoading } = useLibraryStore();
  const { lyricsByTrackId, hydrate: hydrateLyricsStore } = useLyricsStore();
  const {
    currentTrack,
    isPlaying,
    currentTime,
    volume,
    isShuffle,
    repeatMode,
    queue,
    queueIndex,
    playbackRate,
    equalizerBands,
    setCurrentTrack,
    setIsPlaying,
    setCurrentTime,
    setVolume,
    toggleShuffle,
    setRepeatMode,
    restoreSession,
    removeTrack,
    playNext,
    playPrevious,
    setPlaybackRate,
  } = usePlayerStore();
  const loadedTrackIdRef = useRef<string | null>(null);
  const previousVolumeRef = useRef(1);
  const pendingSeekTimeRef = useRef<number | null>(null);
  const sessionHydratedRef = useRef(false);
  const [isQueueOpen, setIsQueueOpen] = useState(false);
  const [isLyricsOpen, setIsLyricsOpen] = useState(false);
  const [isEqualizerOpen, setIsEqualizerOpen] = useState(false);
  const [editingTrackId, setEditingTrackId] = useState<string | null>(null);
  const [lyricsDraft, setLyricsDraft] = useState('');
  const activeLyricLineRef = useRef<HTMLDivElement | null>(null);

  const duration = currentTrack?.duration || 0;
  const isMuted = volume === 0;
  const currentLyrics = currentTrack ? lyricsByTrackId[currentTrack.id] ?? '' : '';
  const isEditingLyrics = currentTrack ? editingTrackId === currentTrack.id : false;
  const parsedLyrics = useMemo(() => parseLyrics(currentLyrics), [currentLyrics]);
  const activeLyricIndex = parsedLyrics.type === 'timed'
    ? getActiveLyricIndex(parsedLyrics.lines, currentTime)
    : -1;

  useEffect(() => {
    hydrateLyricsStore();
  }, [hydrateLyricsStore]);

  useEffect(() => {
    if (!isLyricsOpen || parsedLyrics.type !== 'timed' || !activeLyricLineRef.current) {
      return;
    }

    activeLyricLineRef.current.scrollIntoView({
      block: 'nearest',
      behavior: 'smooth',
    });
  }, [activeLyricIndex, isLyricsOpen, parsedLyrics.type]);

  useEffect(() => {
    if (isLibraryLoading || sessionHydratedRef.current) {
      return;
    }

    const snapshot = loadPlaybackSession();
    sessionHydratedRef.current = true;

    if (!snapshot) {
      return;
    }

    const trackMap = new Map(tracks.map((track) => [track.id, track]));
    const restoredQueue = snapshot.queueTrackIds
      .map((trackId) => trackMap.get(trackId))
      .filter((track): track is Track => track !== undefined);

    let nextQueue = restoredQueue;

    if (snapshot.currentTrackId && !nextQueue.some((track) => track.id === snapshot.currentTrackId)) {
      const restoredCurrentTrack = trackMap.get(snapshot.currentTrackId);

      if (restoredCurrentTrack) {
        nextQueue = [restoredCurrentTrack, ...nextQueue];
      }
    }

    const restoredQueueIndex = snapshot.currentTrackId
      ? nextQueue.findIndex((track) => track.id === snapshot.currentTrackId)
      : snapshot.queueIndex;

    pendingSeekTimeRef.current = snapshot.currentTime > 0 ? snapshot.currentTime : null;

    restoreSession({
      queue: nextQueue,
      queueIndex: restoredQueueIndex,
      currentTime: snapshot.currentTime,
      volume: snapshot.volume,
      isShuffle: snapshot.isShuffle,
      repeatMode: snapshot.repeatMode,
      isPlaying: snapshot.isPlaying,
      playbackRate: snapshot.playbackRate,
      equalizerBands: snapshot.equalizerBands,
    });
  }, [isLibraryLoading, restoreSession, tracks]);

  useEffect(() => {
    let cancelled = false;

    const syncPlayback = async () => {
      if (!currentTrack) {
        loadedTrackIdRef.current = null;
        await audioService.pause();
        audioService.seek(0);
        setIsPlaying(false);
        setCurrentTime(0);
        return;
      }

      if (loadedTrackIdRef.current !== currentTrack.id) {
        loadedTrackIdRef.current = currentTrack.id;
        setCurrentTime(0);
        await audioService.load(currentTrack.fileUrl);

        if (pendingSeekTimeRef.current !== null) {
          audioService.seek(pendingSeekTimeRef.current);
          setCurrentTime(pendingSeekTimeRef.current);
          pendingSeekTimeRef.current = null;
        }
      }

      if (cancelled) {
        return;
      }

      if (isPlaying) {
        await audioService.play();
      } else {
        await audioService.pause();
      }
    };

    void syncPlayback().catch((error) => {
      if (cancelled) {
        return;
      }

      loadedTrackIdRef.current = null;
      setIsPlaying(false);
      setCurrentTime(0);
      console.error('Failed to sync playback', error);
    });

    return () => {
      cancelled = true;
    };
  }, [currentTrack, isPlaying, setCurrentTime, setIsPlaying]);

  const persistedCurrentTime = currentTrack ? Math.floor(currentTime) : 0;

  useEffect(() => {
    if (!sessionHydratedRef.current) {
      return;
    }

    savePlaybackSession({
      currentTrackId: currentTrack?.id ?? null,
      queueTrackIds: queue.map((track) => track.id),
      queueIndex,
      currentTime: persistedCurrentTime,
      volume,
      isShuffle,
      repeatMode,
      isPlaying,
      playbackRate,
      equalizerBands,
    });
  }, [
    currentTrack?.id,
    isPlaying,
    isShuffle,
    persistedCurrentTime,
    queue,
    queueIndex,
    repeatMode,
    volume,
    playbackRate,
    equalizerBands,
  ]);

  useEffect(() => {
    audioService.setVolume(volume);

    if (volume > 0) {
      previousVolumeRef.current = volume;
    }
  }, [volume]);

  useEffect(() => {
    audioService.setPlaybackRate(playbackRate);
  }, [playbackRate]);

  useEffect(() => {
    audioService.setEqualizerBands(equalizerBands);
  }, [equalizerBands]);

  useEffect(() => {
    audioService.onTimeUpdate(setCurrentTime);
    audioService.onEnded(() => {
      const state = usePlayerStore.getState();

      if (state.repeatMode === 'one') {
        audioService.seek(0);
        state.setCurrentTime(0);
        void audioService.play().catch((error) => {
          state.setIsPlaying(false);
          console.error('Failed to restart repeated track', error);
        });
        return;
      }

      const finishedTrackId = state.currentTrack?.id;
      state.playNext();

      const nextState = usePlayerStore.getState();
      const hasAdvanced = nextState.currentTrack?.id && nextState.currentTrack.id !== finishedTrackId;

      if (!hasAdvanced) {
        nextState.setIsPlaying(false);
        nextState.setCurrentTime(0);
        audioService.seek(0);
      }
    });

    return () => {
      audioService.onTimeUpdate(() => {});
      audioService.onEnded(() => {});
    };
  }, [setCurrentTime]);

  useEffect(() => {
    const handleKeyPress = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) {
        return;
      }

      switch (e.key) {
        case ' ':
          e.preventDefault();
          if (currentTrack) setIsPlaying(!isPlaying);
          break;
        case 'ArrowLeft':
          e.preventDefault();
          playPrevious();
          break;
        case 'ArrowRight':
          e.preventDefault();
          playNext();
          break;
        case 'ArrowUp':
          e.preventDefault();
          setVolume(Math.min(1, volume + 0.1));
          break;
        case 'ArrowDown':
          e.preventDefault();
          setVolume(Math.max(0, volume - 0.1));
          break;
        case 'm':
        case 'M':
          e.preventDefault();
          setVolume(volume > 0 ? 0 : previousVolumeRef.current);
          break;
      }
    };

    window.addEventListener('keydown', handleKeyPress);
    return () => window.removeEventListener('keydown', handleKeyPress);
  }, [isPlaying, playNext, playPrevious, setIsPlaying, setVolume, volume, currentTrack]);

  useEffect(() => {
    if (typeof navigator === 'undefined' || !('mediaSession' in navigator)) {
      return;
    }

    const mediaSession = navigator.mediaSession;

    const setHandler = (action: MediaSessionAction, handler: MediaSessionActionHandler | null) => {
      try {
        mediaSession.setActionHandler(action, handler);
      } catch {
        // Some browsers expose MediaSession partially and may reject unsupported actions.
      }
    };

    setHandler('play', () => setIsPlaying(true));
    setHandler('pause', () => setIsPlaying(false));
    setHandler('previoustrack', () => playPrevious());
    setHandler('nexttrack', () => playNext());
    setHandler('seekbackward', (details) => {
      const seekOffset = details.seekOffset ?? 10;
      const nextTime = Math.max(0, audioService.getCurrentTime() - seekOffset);
      audioService.seek(nextTime);
      setCurrentTime(nextTime);
    });
    setHandler('seekforward', (details) => {
      const seekOffset = details.seekOffset ?? 10;
      const durationSeconds = audioService.getDuration() || currentTrack?.duration || 0;
      const nextTime = Math.min(durationSeconds || Number.MAX_SAFE_INTEGER, audioService.getCurrentTime() + seekOffset);
      audioService.seek(nextTime);
      setCurrentTime(nextTime);
    });
    setHandler('seekto', (details) => {
      if (details.seekTime == null) {
        return;
      }

      const durationSeconds = audioService.getDuration() || currentTrack?.duration || 0;
      const nextTime = Math.min(durationSeconds || details.seekTime, Math.max(0, details.seekTime));
      audioService.seek(nextTime);
      setCurrentTime(nextTime);
    });

    return () => {
      setHandler('play', null);
      setHandler('pause', null);
      setHandler('previoustrack', null);
      setHandler('nexttrack', null);
      setHandler('seekbackward', null);
      setHandler('seekforward', null);
      setHandler('seekto', null);
    };
  }, [currentTrack?.duration, playNext, playPrevious, setCurrentTime, setIsPlaying]);

  useEffect(() => {
    if (typeof navigator === 'undefined' || !('mediaSession' in navigator)) {
      return;
    }

    const mediaSession = navigator.mediaSession;

    if (!currentTrack) {
      mediaSession.metadata = null;
      mediaSession.playbackState = 'none';
      return;
    }

    mediaSession.metadata = new MediaMetadata({
      title: currentTrack.title,
      artist: currentTrack.artist,
      album: currentTrack.album,
      artwork: currentTrack.coverUrl
        ? [{
            src: currentTrack.coverUrl,
            sizes: '512x512',
            type: getArtworkType(currentTrack.coverUrl),
          }]
        : [],
    });
    mediaSession.playbackState = isPlaying ? 'playing' : 'paused';
  }, [currentTrack, isPlaying]);

  useEffect(() => {
    if (
      typeof navigator === 'undefined' ||
      !('mediaSession' in navigator) ||
      !currentTrack ||
      currentTrack.duration <= 0 ||
      !Number.isFinite(currentTime)
    ) {
      return;
    }

    const mediaSession = navigator.mediaSession;

    if (typeof mediaSession.setPositionState !== 'function') {
      return;
    }

    try {
      mediaSession.setPositionState({
        duration: currentTrack.duration,
        playbackRate: 1,
        position: Math.min(currentTrack.duration, Math.max(0, currentTime)),
      });
    } catch {
      // Ignore browsers with partial or inconsistent position state support.
    }
  }, [currentTime, currentTrack]);

  const togglePlay = () => setIsPlaying(!isPlaying);

  const jumpToQueueTrack = (track: Track) => {
    setCurrentTrack(track);
    setIsPlaying(true);
  };

  const toggleQueuePanel = () => {
    setIsLyricsOpen(false);
    setIsEqualizerOpen(false);
    setIsQueueOpen((open) => !open);
  };

  const toggleLyricsPanel = () => {
    setIsQueueOpen(false);
    setIsEqualizerOpen(false);
    setIsLyricsOpen((open) => !open);
  };

  const toggleEqualizerPanel = () => {
    setIsQueueOpen(false);
    setIsLyricsOpen(false);
    setIsEqualizerOpen((open) => !open);
  };

  const removeFromQueue = (trackId: string, e: React.MouseEvent<HTMLButtonElement>) => {
    e.stopPropagation();
    removeTrack(trackId);
  };

  const beginLyricsEdit = () => {
    if (!currentTrack) {
      return;
    }

    setLyricsDraft(currentLyrics);
    setEditingTrackId(currentTrack.id);
  };

  const handleSeek = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!currentTrack || currentTrack.duration <= 0) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const percent = Math.min(1, Math.max(0, (e.clientX - rect.left) / rect.width));
    const time = percent * currentTrack.duration;
    audioService.seek(time);
    setCurrentTime(time);
  };

  const formatTime = (seconds: number) => {
    if (!Number.isFinite(seconds) || seconds < 0) {
      return '0:00';
    }

    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const handleVolumeChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const newVolume = parseFloat(e.target.value);
    setVolume(newVolume);
  };

  const toggleMute = () => {
    setVolume(volume > 0 ? 0 : previousVolumeRef.current);
  };

  const cycleRepeat = () => {
    const modes: ('off' | 'all' | 'one')[] = ['off', 'all', 'one'];
    const currentIndex = modes.indexOf(repeatMode);
    setRepeatMode(modes[(currentIndex + 1) % modes.length]);
  };

  const saveLyrics = () => {
    if (!currentTrack) {
      return;
    }

    useLyricsStore.getState().setLyrics(currentTrack.id, lyricsDraft);
    setEditingTrackId(null);
  };

  const clearLyrics = () => {
    if (!currentTrack) {
      return;
    }

    useLyricsStore.getState().removeLyrics(currentTrack.id);
    setLyricsDraft('');
    setEditingTrackId(null);
  };

  const progress = currentTrack && currentTrack.duration > 0
    ? Math.min(100, Math.max(0, (currentTime / currentTrack.duration) * 100))
    : 0;
  const upcomingCount = queueIndex >= 0 ? Math.max(0, queue.length - queueIndex - 1) : Math.max(0, queue.length - 1);

  return (
    <div className="fixed bottom-0 left-0 right-0 bg-[#0a0a0a]/95 backdrop-blur-xl border-t border-[#2a2a2a]">
      {isEqualizerOpen && (
        <div className="absolute bottom-full left-4 right-4 mb-4 md:left-auto md:right-8 md:w-[520px]">
          <div className="overflow-hidden rounded-2xl border border-[#2a2a2a] bg-[#050505]/98 shadow-2xl shadow-black/40 backdrop-blur-2xl">
            <div className="flex items-center justify-between border-b border-[#1f1f1f] px-5 py-4">
              <div>
                <div className="text-[11px] uppercase tracking-[0.24em] text-[#737373]">Audio Settings</div>
                <div className="mt-1 text-sm font-medium text-white">Equalizer & Speed</div>
              </div>
              <button
                onClick={() => setIsEqualizerOpen(false)}
                className="rounded-lg p-2 text-[#737373] transition-colors hover:bg-[#141414] hover:text-white"
                title="Close audio settings"
              >
                <X size={16} />
              </button>
            </div>

            <div className="max-h-[480px] overflow-y-auto p-5 space-y-6">
              <EqualizerPanel />

              <div className="border-t border-[#1f1f1f] pt-6">
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center gap-2">
                    <Gauge size={18} className="text-[#737373]" />
                    <h3 className="text-sm font-medium text-white">Playback Speed</h3>
                  </div>
                  <div className="text-sm font-mono text-white">{playbackRate.toFixed(2)}x</div>
                </div>

                <div className="space-y-3">
                  <input
                    type="range"
                    min="0.25"
                    max="2"
                    step="0.05"
                    value={playbackRate}
                    onChange={(e) => setPlaybackRate(parseFloat(e.target.value))}
                    className="h-2 w-full cursor-pointer appearance-none rounded-full bg-[#2a2a2a] [&::-moz-range-thumb]:h-4 [&::-moz-range-thumb]:w-4 [&::-moz-range-thumb]:appearance-none [&::-moz-range-thumb]:rounded-full [&::-moz-range-thumb]:border-0 [&::-moz-range-thumb]:bg-white [&::-moz-range-thumb]:shadow-md [&::-webkit-slider-thumb]:h-4 [&::-webkit-slider-thumb]:w-4 [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:border-0 [&::-webkit-slider-thumb]:bg-white [&::-webkit-slider-thumb]:shadow-md"
                    style={{
                      background: `linear-gradient(to right, #737373 0%, #737373 ${((playbackRate - 0.25) / 1.75) * 100}%, #2a2a2a ${((playbackRate - 0.25) / 1.75) * 100}%, #2a2a2a 100%)`
                    }}
                  />

                  <div className="flex justify-between text-xs font-mono text-[#737373]">
                    <span>0.25x</span>
                    <span>1.00x</span>
                    <span>2.00x</span>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    {[0.5, 0.75, 1, 1.25, 1.5, 1.75, 2].map((speed) => (
                      <button
                        key={speed}
                        onClick={() => setPlaybackRate(speed)}
                        className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-all ${
                          Math.abs(playbackRate - speed) < 0.01
                            ? 'bg-white text-black'
                            : 'border border-[#2a2a2a] bg-[#0a0a0a]/60 text-[#a1a1a1] hover:border-[#3a3a3a] hover:text-white'
                        }`}
                      >
                        {speed}x
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {isQueueOpen && (
        <div className="absolute bottom-full left-4 right-4 mb-4 md:left-auto md:right-8 md:w-[420px]">
          <div className="overflow-hidden rounded-2xl border border-[#2a2a2a] bg-[#050505]/98 shadow-2xl shadow-black/40 backdrop-blur-2xl">
            <div className="flex items-center justify-between border-b border-[#1f1f1f] px-5 py-4">
              <div>
                <div className="text-[11px] uppercase tracking-[0.24em] text-[#737373]">Playback Queue</div>
                <div className="mt-1 text-sm font-medium text-white">
                  {queue.length} tracks
                  {upcomingCount > 0 ? ` - ${upcomingCount} up next` : ''}
                </div>
              </div>
              <button
                onClick={() => setIsQueueOpen(false)}
                className="rounded-lg p-2 text-[#737373] transition-colors hover:bg-[#141414] hover:text-white"
                title="Close queue"
              >
                <X size={16} />
              </button>
            </div>

            {queue.length > 0 ? (
              <div className="max-h-[420px] overflow-y-auto p-2">
                {queue.map((track, index) => {
                  const isCurrent = currentTrack?.id === track.id && index === queueIndex;

                  return (
                    <div
                      key={`${track.id}-${index}`}
                      onClick={() => jumpToQueueTrack(track)}
                      className={`flex w-full cursor-pointer items-center gap-3 rounded-xl px-3 py-3 text-left transition-all ${
                        isCurrent
                          ? 'bg-white text-black'
                          : 'text-white hover:bg-[#111111]'
                      }`}
                      role="button"
                      tabIndex={0}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          jumpToQueueTrack(track);
                        }
                      }}
                    >
                      <div className={`flex h-9 w-9 items-center justify-center rounded-lg border text-xs font-mono ${
                        isCurrent
                          ? 'border-black/10 bg-black/10 text-black'
                          : 'border-[#222222] bg-[#0d0d0d] text-[#737373]'
                      }`}>
                        {isCurrent ? (isPlaying ? <Pause size={14} /> : <Play size={14} className="ml-0.5" />) : index + 1}
                      </div>

                      <TrackArtwork
                        track={track}
                        size={44}
                        className={isCurrent ? 'border-black/10 bg-black/5' : 'border-[#1f1f1f] bg-[#0a0a0a]'}
                      />

                      <div className="min-w-0 flex-1">
                        <div className={`truncate text-sm font-medium ${isCurrent ? 'text-black' : 'text-white'}`}>
                          {track.title}
                        </div>
                        <div className={`mt-1 truncate text-xs ${isCurrent ? 'text-black/65' : 'text-[#737373]'}`}>
                          {track.artist}
                          {track.album ? ` - ${track.album}` : ''}
                        </div>
                      </div>

                      <div className={`hidden text-xs font-mono md:block ${isCurrent ? 'text-black/65' : 'text-[#5f5f5f]'}`}>
                        {formatTime(track.duration)}
                      </div>

                      <button
                        onClick={(e) => removeFromQueue(track.id, e)}
                        className={`rounded-lg p-2 transition-colors ${
                          isCurrent
                            ? 'text-black/65 hover:bg-black/10 hover:text-black'
                            : 'text-[#6a6a6a] hover:bg-[#1a1a1a] hover:text-white'
                        }`}
                        title="Remove from queue"
                      >
                        <X size={14} />
                      </button>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="px-5 py-10 text-center">
                <div className="text-sm font-medium text-white">Queue is empty</div>
                <div className="mt-2 text-xs text-[#737373]">
                  Start playback from your library or a playlist to build a queue.
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {isLyricsOpen && (
        <div className="absolute bottom-full left-4 right-4 mb-4 md:left-auto md:right-8 md:w-[420px]">
          <div className="overflow-hidden rounded-2xl border border-[#2a2a2a] bg-[#050505]/98 shadow-2xl shadow-black/40 backdrop-blur-2xl">
            <div className="flex items-center justify-between border-b border-[#1f1f1f] px-5 py-4">
              <div>
                <div className="text-[11px] uppercase tracking-[0.24em] text-[#737373]">Lyrics</div>
                <div className="mt-1 text-sm font-medium text-white">
                  {currentTrack ? currentTrack.title : 'No track selected'}
                </div>
              </div>
              <button
                onClick={() => setIsLyricsOpen(false)}
                className="rounded-lg p-2 text-[#737373] transition-colors hover:bg-[#141414] hover:text-white"
                title="Close lyrics"
              >
                <X size={16} />
              </button>
            </div>

            {currentTrack ? (
              <div className="p-5">
                <div className="flex items-center gap-4 border-b border-[#1a1a1a] pb-4">
                  <TrackArtwork
                    track={currentTrack}
                    size={56}
                    className="border-[#202020] bg-[#121212]"
                  />

                  <div className="min-w-0 flex-1">
                    <div className="truncate text-sm font-medium text-white">{currentTrack.title}</div>
                    <div className="mt-1 truncate text-xs text-[#737373]">{currentTrack.artist}</div>
                    <div className="mt-1 truncate text-xs text-[#5f5f5f]">{currentTrack.album}</div>
                  </div>
                </div>

                {isEditingLyrics ? (
                  <div className="mt-4">
                    <textarea
                      value={lyricsDraft}
                      onChange={(e) => setLyricsDraft(e.target.value)}
                      placeholder="Paste plain text lyrics or LRC lyrics here..."
                      className="h-64 w-full resize-none rounded-2xl border border-[#222222] bg-[#0b0b0b] px-4 py-3 text-sm text-white placeholder-[#4f4f4f] focus:border-[#3a3a3a] focus:outline-none"
                    />
                    <div className="mt-3 text-xs text-[#737373]">
                      Tip: LRC timestamps like `[01:24.50]` are supported and will sync with playback automatically.
                    </div>
                    <div className="mt-4 flex items-center justify-between">
                      <button
                        onClick={clearLyrics}
                        className="rounded-lg px-3 py-2 text-sm text-[#737373] transition-colors hover:bg-[#141414] hover:text-white"
                      >
                        Clear
                      </button>
                      <div className="flex gap-2">
                        <button
                          onClick={() => {
                            setEditingTrackId(null);
                            setLyricsDraft(currentLyrics);
                          }}
                          className="rounded-lg border border-[#2a2a2a] px-4 py-2 text-sm text-white transition-colors hover:border-[#3a3a3a] hover:bg-[#121212]"
                        >
                          Cancel
                        </button>
                        <button
                          onClick={saveLyrics}
                          className="rounded-lg bg-white px-4 py-2 text-sm font-medium text-black transition-colors hover:bg-[#e7e7e7]"
                        >
                          Save lyrics
                        </button>
                      </div>
                    </div>
                  </div>
                ) : currentLyrics ? (
                  <div className="mt-4 max-h-[360px] overflow-y-auto pr-1">
                    {parsedLyrics.type === 'timed' ? (
                      <div className="space-y-3 py-1">
                        {parsedLyrics.lines.map((line, index) => {
                          const isActive = index === activeLyricIndex;

                          return (
                            <div
                              key={`${line.time}-${index}`}
                              ref={isActive ? activeLyricLineRef : null}
                              className={`rounded-xl px-3 py-2 transition-all ${
                                isActive
                                  ? 'bg-white text-black'
                                  : 'text-[#737373]'
                              }`}
                            >
                              <div className="text-[11px] font-mono uppercase tracking-[0.16em] opacity-60">
                                {formatTime(line.time)}
                              </div>
                              <div className="mt-1 text-sm leading-6">
                                {line.text}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    ) : (
                      <div className="whitespace-pre-wrap rounded-2xl border border-[#1f1f1f] bg-[#090909] px-4 py-4 text-sm leading-7 text-[#d6d6d6]">
                        {parsedLyrics.lines.join('\n')}
                      </div>
                    )}

                    <div className="mt-4 flex justify-end">
                      <button
                        onClick={beginLyricsEdit}
                        className="rounded-lg border border-[#2a2a2a] px-4 py-2 text-sm text-white transition-colors hover:border-[#3a3a3a] hover:bg-[#121212]"
                      >
                        Edit lyrics
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="mt-4 rounded-2xl border border-dashed border-[#232323] px-5 py-10 text-center">
                    <div className="text-sm font-medium text-white">No lyrics yet</div>
                    <div className="mt-2 text-xs text-[#737373]">
                      Add plain text lyrics or paste LRC lyrics for synced playback.
                    </div>
                    <button
                      onClick={beginLyricsEdit}
                      className="mt-5 rounded-lg bg-white px-4 py-2 text-sm font-medium text-black transition-colors hover:bg-[#e7e7e7]"
                    >
                      Add lyrics
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <div className="px-5 py-10 text-center">
                <div className="text-sm font-medium text-white">No track selected</div>
                <div className="mt-2 text-xs text-[#737373]">
                  Start playing a track to view or edit lyrics.
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      <div className="px-8 py-6">
        <div className="mb-6">
          <div
            onClick={handleSeek}
            className="group relative h-1 w-full cursor-pointer rounded-full bg-[#2a2a2a]"
          >
            <div
              className="h-full rounded-full bg-white transition-all"
              style={{ width: `${progress}%` }}
            />
            <div
              className="absolute top-1/2 h-3 w-3 -translate-y-1/2 rounded-full bg-white opacity-0 shadow-lg transition-opacity group-hover:opacity-100"
              style={{ left: `${progress}%`, transform: 'translate(-50%, -50%)' }}
            />
          </div>
          <div className="mt-2 flex justify-between font-mono text-xs text-[#737373]">
            <span>{formatTime(currentTime)}</span>
            <span>{formatTime(duration)}</span>
          </div>
        </div>

        <div className="flex items-center justify-between">
          <div className="mr-8 flex min-w-0 flex-1 items-center gap-4">
            {currentTrack ? (
              <>
                <TrackArtwork
                  track={currentTrack}
                  size={64}
                  className="border-[#202020] bg-[#121212] shadow-lg shadow-black/20"
                />

                <div className="min-w-0 flex-1">
                  <div className="truncate text-sm font-medium text-white">{currentTrack.title}</div>
                  <div className="mt-1 truncate text-xs text-[#737373]">{currentTrack.artist}</div>
                  <div className="mt-1 truncate text-xs text-[#5f5f5f]">{currentTrack.album}</div>
                  {queue.length > 0 && (
                    <div className="mt-2 text-[11px] uppercase tracking-[0.22em] text-[#5f5f5f]">
                      Queue {queueIndex >= 0 ? `${queueIndex + 1}/${queue.length}` : `${queue.length} tracks`}
                    </div>
                  )}
                </div>
              </>
            ) : (
              <div className="text-sm text-[#737373]">No track selected</div>
            )}
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={toggleShuffle}
              className={`rounded-lg p-2 transition-all ${
                isShuffle
                  ? 'bg-blue-500/10 text-blue-500'
                  : 'text-[#737373] hover:bg-[#1a1a1a] hover:text-white'
              }`}
              title="Shuffle"
            >
              <Shuffle size={18} />
            </button>

            <button
              onClick={playPrevious}
              disabled={!currentTrack}
              className="rounded-lg p-2 text-white transition-all hover:bg-[#1a1a1a] disabled:cursor-not-allowed disabled:text-[#3a3a3a] disabled:hover:bg-transparent"
            >
              <SkipBack size={20} />
            </button>

            <button
              onClick={togglePlay}
              disabled={!currentTrack}
              className="rounded-full bg-white p-4 text-black transition-transform hover:scale-105 active:scale-95 disabled:cursor-not-allowed disabled:bg-[#2a2a2a] disabled:text-[#3a3a3a] disabled:hover:scale-100"
            >
              {isPlaying ? <Pause size={20} /> : <Play size={20} className="ml-0.5" />}
            </button>

            <button
              onClick={playNext}
              disabled={!currentTrack}
              className="rounded-lg p-2 text-white transition-all hover:bg-[#1a1a1a] disabled:cursor-not-allowed disabled:text-[#3a3a3a] disabled:hover:bg-transparent"
            >
              <SkipForward size={20} />
            </button>

            <button
              onClick={cycleRepeat}
              className={`rounded-lg p-2 transition-all ${
                repeatMode !== 'off'
                  ? 'bg-blue-500/10 text-blue-500'
                  : 'text-[#737373] hover:bg-[#1a1a1a] hover:text-white'
              }`}
              title={`Repeat: ${repeatMode}`}
            >
              {repeatMode === 'one' ? <Repeat1 size={18} /> : <Repeat size={18} />}
            </button>

            <button
              onClick={toggleQueuePanel}
              className={`rounded-lg p-2 transition-all ${
                isQueueOpen
                  ? 'bg-[#1a1a1a] text-white'
                  : 'text-[#737373] hover:bg-[#1a1a1a] hover:text-white'
              }`}
              title="Playback queue"
            >
              <div className="relative">
                <ListMusic size={18} />
                {queue.length > 0 && (
                  <span className="absolute -right-2.5 -top-2.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-white px-1 text-[9px] font-semibold text-black">
                    {queue.length}
                  </span>
                )}
              </div>
            </button>

            <button
              onClick={toggleLyricsPanel}
              className={`rounded-lg p-2 transition-all ${
                isLyricsOpen
                  ? 'bg-[#1a1a1a] text-white'
                  : 'text-[#737373] hover:bg-[#1a1a1a] hover:text-white'
              }`}
              title="Lyrics"
            >
              <FileText size={18} />
            </button>

            <button
              onClick={toggleEqualizerPanel}
              className={`rounded-lg p-2 transition-all ${
                isEqualizerOpen
                  ? 'bg-[#1a1a1a] text-white'
                  : 'text-[#737373] hover:bg-[#1a1a1a] hover:text-white'
              }`}
              title="Audio settings"
            >
              <Sliders size={18} />
            </button>

            <div className="ml-2 flex items-center gap-2 border-l border-[#2a2a2a] pl-2">
              <button
                onClick={toggleMute}
                className="rounded-lg p-2 text-[#737373] transition-all hover:bg-[#1a1a1a] hover:text-white"
              >
                {isMuted || volume === 0 ? (
                  <VolumeX size={18} />
                ) : volume < 0.5 ? (
                  <Volume1 size={18} />
                ) : (
                  <Volume2 size={18} />
                )}
              </button>
              <div className="group w-24">
                <input
                  type="range"
                  min="0"
                  max="1"
                  step="0.01"
                  value={isMuted ? 0 : volume}
                  onChange={handleVolumeChange}
                  className="h-1 w-full cursor-pointer appearance-none rounded-full bg-[#2a2a2a] [&::-moz-range-thumb]:h-2.5 [&::-moz-range-thumb]:w-2.5 [&::-moz-range-thumb]:rounded-full [&::-moz-range-thumb]:border-0 [&::-moz-range-thumb]:bg-white [&::-moz-range-thumb]:opacity-0 [&::-moz-range-thumb]:shadow-md [&::-moz-range-thumb]:transition-opacity [&::-webkit-slider-runnable-track]:h-1 [&::-webkit-slider-runnable-track]:rounded-full [&::-webkit-slider-runnable-track]:bg-[#737373] [&::-webkit-slider-thumb]:h-2.5 [&::-webkit-slider-thumb]:w-2.5 [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:border-0 [&::-webkit-slider-thumb]:bg-white [&::-webkit-slider-thumb]:opacity-0 [&::-webkit-slider-thumb]:shadow-md [&::-webkit-slider-thumb]:transition-opacity group-hover:[&::-moz-range-thumb]:opacity-100 group-hover:[&::-webkit-slider-thumb]:opacity-100"
                  style={{
                    background: `linear-gradient(to right, #737373 0%, #737373 ${(isMuted ? 0 : volume) * 100}%, #2a2a2a ${(isMuted ? 0 : volume) * 100}%, #2a2a2a 100%)`
                  }}
                />
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
