'use client';

import { useEffect, useState } from 'react';
import { usePlaylistStore } from '@/stores/playlistStore';
import { useLibraryStore } from '@/stores/libraryStore';
import { Plus, Trash2 } from 'lucide-react';

export default function PlaylistPanel() {
  const { playlists, loadPlaylists, createPlaylist, deletePlaylist, currentPlaylist, setCurrentPlaylist } = usePlaylistStore();
  const { tracks } = useLibraryStore();
  const [newPlaylistName, setNewPlaylistName] = useState('');
  const [showInput, setShowInput] = useState(false);

  useEffect(() => {
    loadPlaylists();
  }, [loadPlaylists]);

  const handleCreate = async () => {
    if (!newPlaylistName.trim()) return;
    await createPlaylist(newPlaylistName);
    setNewPlaylistName('');
    setShowInput(false);
  };

  const handleDelete = async (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (confirm('Delete this playlist?')) {
      await deletePlaylist(id);
      if (currentPlaylist?.id === id) {
        setCurrentPlaylist(null);
      }
    }
  };

  const getPlaylistTracks = (trackIds: string[]) => {
    return tracks.filter(t => trackIds.includes(t.id));
  };

  return (
    <div className="w-64 bg-gray-900 border-r border-gray-800 flex flex-col">
      <div className="p-4 border-b border-gray-800">
        <h2 className="text-lg font-semibold text-white mb-4">Playlists</h2>

        {showInput ? (
          <div className="flex gap-2">
            <input
              type="text"
              value={newPlaylistName}
              onChange={(e) => setNewPlaylistName(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleCreate()}
              placeholder="Playlist name"
              className="flex-1 px-3 py-2 bg-gray-800 text-white rounded text-sm"
              autoFocus
            />
            <button
              onClick={handleCreate}
              className="px-3 py-2 bg-white text-black rounded text-sm hover:bg-gray-200"
            >
              Add
            </button>
          </div>
        ) : (
          <button
            onClick={() => setShowInput(true)}
            className="w-full flex items-center gap-2 px-3 py-2 bg-gray-800 hover:bg-gray-700 text-white rounded text-sm"
          >
            <Plus size={16} />
            New Playlist
          </button>
        )}
      </div>

      <div className="flex-1 overflow-y-auto">
        <div
          onClick={() => setCurrentPlaylist(null)}
          className={`p-4 cursor-pointer hover:bg-gray-800 ${
            currentPlaylist === null ? 'bg-gray-800' : ''
          }`}
        >
          <div className="font-medium text-white truncate">All Tracks</div>
          <div className="text-xs text-gray-400">{tracks.length} tracks</div>
        </div>

        {playlists.map((playlist) => {
          const playlistTracks = getPlaylistTracks(playlist.trackIds);
          return (
            <div
              key={playlist.id}
              onClick={() => setCurrentPlaylist(playlist)}
              className={`p-4 cursor-pointer hover:bg-gray-800 group ${
                currentPlaylist?.id === playlist.id ? 'bg-gray-800' : ''
              }`}
            >
              <div className="flex items-center justify-between">
                <div className="flex-1 min-w-0">
                  <div className="font-medium text-white truncate">{playlist.name}</div>
                  <div className="text-xs text-gray-400">{playlistTracks.length} tracks</div>
                </div>
                <button
                  onClick={(e) => handleDelete(playlist.id, e)}
                  className="p-1 opacity-0 group-hover:opacity-100 hover:text-red-500 transition-opacity"
                >
                  <Trash2 size={16} />
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
