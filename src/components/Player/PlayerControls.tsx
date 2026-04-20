'use client';

import { useEffect, useRef } from 'react';
import { usePlayerStore } from '@/stores/playerStore';
import { AudioService } from '@/services/AudioService';
import { Play, Pause, SkipBack, SkipForward, Repeat, Shuffle } from 'lucide-react';

const audioService = new AudioService();

export default function PlayerControls() {
  const {
    currentTrack,
    isPlaying,
    currentTime,
    volume,
    isShuffle,
    repeatMode,
    setIsPlaying,
    setCurrentTime,
    toggleShuffle,
    setRepeatMode,
    playNext,
    playPrevious,
  } = usePlayerStore();

  const progressRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (currentTrack) {
      audioService.load(currentTrack.fileUrl);
      if (isPlaying) {
        audioService.play();
      }
    }
  }, [currentTrack]);

  useEffect(() => {
    if (isPlaying) {
      audioService.play();
    } else {
      audioService.pause();
    }
  }, [isPlaying]);

  useEffect(() => {
    audioService.setVolume(volume);
  }, [volume]);

  useEffect(() => {
    audioService.onTimeUpdate(setCurrentTime);
    audioService.onEnded(() => {
      if (repeatMode === 'one') {
        audioService.seek(0);
        audioService.play();
      } else {
        playNext();
      }
    });
  }, [repeatMode, setCurrentTime, playNext]);

  const togglePlay = () => setIsPlaying(!isPlaying);

  const handleSeek = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!progressRef.current || !currentTrack) return;
    const rect = progressRef.current.getBoundingClientRect();
    const percent = (e.clientX - rect.left) / rect.width;
    const time = percent * currentTrack.duration;
    audioService.seek(time);
    setCurrentTime(time);
  };

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const cycleRepeat = () => {
    const modes: ('off' | 'all' | 'one')[] = ['off', 'all', 'one'];
    const currentIndex = modes.indexOf(repeatMode);
    setRepeatMode(modes[(currentIndex + 1) % modes.length]);
  };

  if (!currentTrack) {
    return (
      <div className="fixed bottom-0 left-0 right-0 bg-gray-900 border-t border-gray-800 p-4">
        <div className="text-center text-gray-500">No track selected</div>
      </div>
    );
  }

  const progress = (currentTime / currentTrack.duration) * 100;

  return (
    <div className="fixed bottom-0 left-0 right-0 bg-gray-900 border-t border-gray-800 p-4">
      <div className="max-w-7xl mx-auto">
        <div className="flex items-center justify-between mb-2">
          <div className="flex-1">
            <div className="font-medium text-white">{currentTrack.title}</div>
            <div className="text-sm text-gray-400">{currentTrack.artist}</div>
          </div>

          <div className="flex items-center gap-4">
            <button
              onClick={toggleShuffle}
              className={`p-2 rounded-full hover:bg-gray-800 ${isShuffle ? 'text-green-500' : 'text-gray-400'}`}
            >
              <Shuffle size={20} />
            </button>

            <button onClick={playPrevious} className="p-2 rounded-full hover:bg-gray-800 text-white">
              <SkipBack size={24} />
            </button>

            <button
              onClick={togglePlay}
              className="p-3 rounded-full bg-white hover:bg-gray-200 text-black"
            >
              {isPlaying ? <Pause size={24} /> : <Play size={24} />}
            </button>

            <button onClick={playNext} className="p-2 rounded-full hover:bg-gray-800 text-white">
              <SkipForward size={24} />
            </button>

            <button
              onClick={cycleRepeat}
              className={`p-2 rounded-full hover:bg-gray-800 ${repeatMode !== 'off' ? 'text-green-500' : 'text-gray-400'}`}
            >
              <Repeat size={20} />
              {repeatMode === 'one' && <span className="text-xs ml-1">1</span>}
            </button>
          </div>

          <div className="flex-1" />
        </div>

        <div className="flex items-center gap-2">
          <span className="text-xs text-gray-400 w-12">{formatTime(currentTime)}</span>
          <div
            ref={progressRef}
            onClick={handleSeek}
            className="flex-1 h-1 bg-gray-700 rounded-full cursor-pointer"
          >
            <div
              className="h-full bg-white rounded-full"
              style={{ width: `${progress}%` }}
            />
          </div>
          <span className="text-xs text-gray-400 w-12">{formatTime(currentTrack.duration)}</span>
        </div>
      </div>
    </div>
  );
}
