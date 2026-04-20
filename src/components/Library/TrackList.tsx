'use client';

import { useEffect } from 'react';
import { useLibraryStore } from '@/stores/libraryStore';
import { usePlayerStore } from '@/stores/playerStore';
import { usePlaylistStore } from '@/stores/playlistStore';
import type { Track } from '@/types';
import { Play, Plus, Trash2, X } from 'lucide-react';

export default function TrackList() {
  const { tracks, isLoading, loadTracks, deleteTrack } = useLibraryStore();
  const { setQueue, setIsPlaying } = usePlayerStore();
  const { currentPlaylist, addTrackToPlaylist, removeTrackFromPlaylist, setCurrentPlaylist } = usePlaylistStore();

  useEffect(() => {
    loadTracks();
  }, [loadTracks]);

  const playlistTrackIds = new Set(currentPlaylist?.trackIds ?? []);
  const trackMap = new Map(tracks.map((track) => [track.id, track]));
  const playlistTracks = currentPlaylist
    ? currentPlaylist.trackIds
        .map((trackId) => trackMap.get(trackId))
        .filter((track): track is Track => track !== undefined)
    : tracks;
  const availableTracks = currentPlaylist
    ? tracks.filter((track) => !playlistTrackIds.has(track.id))
    : [];
  const displayedTracks = currentPlaylist ? playlistTracks : tracks;

  const handlePlay = (queueTracks: Track[], index: number) => {
    setQueue(queueTracks, index);
    setIsPlaying(true);
  };

  const handleDelete = async (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (confirm('Delete this track?')) {
      await deleteTrack(id);
    }
  };

  const handleAddToPlaylist = async (trackId: string, e: React.MouseEvent) => {
    e.stopPropagation();

    if (!currentPlaylist) {
      return;
    }

    await addTrackToPlaylist(currentPlaylist.id, trackId);
  };

  const handleRemoveFromPlaylist = async (trackId: string, e: React.MouseEvent) => {
    e.stopPropagation();

    if (!currentPlaylist) {
      return;
    }

    await removeTrackFromPlaylist(currentPlaylist.id, trackId);
  };

  const formatDuration = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  if (isLoading) {
    return <div className="p-8 text-center text-gray-400">Loading...</div>;
  }

  if (!currentPlaylist && tracks.length === 0) {
    return (
      <div className="p-8 text-center text-gray-400">
        No tracks yet. Upload some music to get started.
      </div>
    );
  }

  return (
    <div className="space-y-6 p-8">
      {currentPlaylist && (
        <div className="flex items-center justify-between rounded-lg border border-gray-800 bg-gray-900/60 p-4">
          <div>
            <div className="text-xs uppercase tracking-[0.2em] text-gray-500">Playlist</div>
            <div className="mt-1 text-lg font-semibold text-white">{currentPlaylist.name}</div>
            <div className="mt-1 text-sm text-gray-400">{displayedTracks.length} tracks</div>
          </div>
          <button
            onClick={() => setCurrentPlaylist(null)}
            className="rounded-full border border-gray-700 px-4 py-2 text-sm text-white transition-colors hover:border-gray-500 hover:bg-gray-800"
          >
            Show Library
          </button>
        </div>
      )}

      {displayedTracks.length === 0 ? (
        <div className="rounded-lg border border-dashed border-gray-800 p-8 text-center text-gray-400">
          {currentPlaylist ? 'This playlist is empty. Add tracks from your library below.' : 'No tracks yet. Upload some music to get started.'}
        </div>
      ) : (
        <div className="overflow-hidden rounded-lg border border-gray-800 divide-y divide-gray-800">
          {displayedTracks.map((track, index) => (
            <div
              key={track.id}
              className="flex items-center gap-4 p-4 hover:bg-gray-800 cursor-pointer group"
              onClick={() => handlePlay(displayedTracks, index)}
            >
              <button className="p-2 opacity-0 group-hover:opacity-100 transition-opacity">
                <Play size={20} className="text-white" />
              </button>

              <div className="flex-1 min-w-0">
                <div className="font-medium text-white truncate">{track.title}</div>
                <div className="text-sm text-gray-400 truncate">{track.artist}</div>
              </div>

              <div className="hidden text-sm text-gray-400 md:block">{track.album}</div>
              <div className="text-sm text-gray-400">{formatDuration(track.duration)}</div>

              {currentPlaylist && (
                <button
                  onClick={(e) => handleRemoveFromPlaylist(track.id, e)}
                  className="p-2 opacity-0 group-hover:opacity-100 hover:text-amber-400 transition-opacity"
                  title="Remove from playlist"
                >
                  <X size={18} />
                </button>
              )}

              <button
                onClick={(e) => handleDelete(track.id, e)}
                className="p-2 opacity-0 group-hover:opacity-100 hover:text-red-500 transition-opacity"
                title="Delete from library"
              >
                <Trash2 size={18} />
              </button>
            </div>
          ))}
        </div>
      )}

      {currentPlaylist && availableTracks.length > 0 && (
        <div>
          <div className="mb-3 text-sm font-medium text-gray-400">Add From Library</div>
          <div className="overflow-hidden rounded-lg border border-gray-800 divide-y divide-gray-800">
            {availableTracks.map((track) => (
              <div key={track.id} className="flex items-center gap-4 p-4">
                <div className="flex-1 min-w-0">
                  <div className="font-medium text-white truncate">{track.title}</div>
                  <div className="text-sm text-gray-400 truncate">{track.artist}</div>
                </div>

                <div className="hidden text-sm text-gray-400 md:block">{track.album}</div>
                <div className="text-sm text-gray-400">{formatDuration(track.duration)}</div>

                <button
                  onClick={(e) => handleAddToPlaylist(track.id, e)}
                  className="p-2 text-gray-300 transition-colors hover:text-green-400"
                  title="Add to playlist"
                >
                  <Plus size={18} />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
