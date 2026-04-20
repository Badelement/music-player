'use client';

import { useEffect } from 'react';
import { useLibraryStore } from '@/stores/libraryStore';
import { usePlayerStore } from '@/stores/playerStore';
import { Play, Trash2 } from 'lucide-react';

export default function TrackList() {
  const { tracks, isLoading, loadTracks, deleteTrack } = useLibraryStore();
  const { setCurrentTrack, setQueue, setIsPlaying } = usePlayerStore();

  useEffect(() => {
    loadTracks();
  }, [loadTracks]);

  const handlePlay = (index: number) => {
    setQueue(tracks);
    setCurrentTrack(tracks[index]);
    setIsPlaying(true);
  };

  const handleDelete = async (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (confirm('Delete this track?')) {
      await deleteTrack(id);
    }
  };

  const formatDuration = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  if (isLoading) {
    return <div className="p-8 text-center text-gray-400">Loading...</div>;
  }

  if (tracks.length === 0) {
    return (
      <div className="p-8 text-center text-gray-400">
        No tracks yet. Upload some music to get started.
      </div>
    );
  }

  return (
    <div className="divide-y divide-gray-800">
      {tracks.map((track, index) => (
        <div
          key={track.id}
          className="flex items-center gap-4 p-4 hover:bg-gray-800 cursor-pointer group"
          onClick={() => handlePlay(index)}
        >
          <button className="p-2 opacity-0 group-hover:opacity-100 transition-opacity">
            <Play size={20} className="text-white" />
          </button>

          <div className="flex-1 min-w-0">
            <div className="font-medium text-white truncate">{track.title}</div>
            <div className="text-sm text-gray-400 truncate">{track.artist}</div>
          </div>

          <div className="text-sm text-gray-400">{track.album}</div>
          <div className="text-sm text-gray-400">{formatDuration(track.duration)}</div>

          <button
            onClick={(e) => handleDelete(track.id, e)}
            className="p-2 opacity-0 group-hover:opacity-100 hover:text-red-500 transition-opacity"
          >
            <Trash2 size={18} />
          </button>
        </div>
      ))}
    </div>
  );
}
