'use client';

import { useEffect, useState } from 'react';
import { usePlaylistStore } from '@/stores/playlistStore';
import { useLibraryStore } from '@/stores/libraryStore';
import { useUIStore } from '@/stores/uiStore';
import { Plus, Trash2, Edit2, Check, X } from 'lucide-react';

export default function PlaylistPanel() {
  const { playlists, loadPlaylists, createPlaylist, deletePlaylist, renamePlaylist, currentPlaylist, setCurrentPlaylist } = usePlaylistStore();
  const { tracks } = useLibraryStore();
  const requestConfirm = useUIStore((state) => state.requestConfirm);
  const showToast = useUIStore((state) => state.showToast);
  const [newPlaylistName, setNewPlaylistName] = useState('');
  const [showInput, setShowInput] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingName, setEditingName] = useState('');

  useEffect(() => {
    loadPlaylists();
  }, [loadPlaylists]);

  const handleCreate = async () => {
    const trimmedName = newPlaylistName.trim();

    if (!trimmedName) return;

    await createPlaylist(trimmedName);
    setNewPlaylistName('');
    setShowInput(false);
  };

  const submitRename = async (playlistId: string) => {
    const trimmedName = editingName.trim();

    if (!trimmedName) {
      setEditingName('');
      setEditingId(null);
      return;
    }

    await renamePlaylist(playlistId, trimmedName);
    setEditingId(null);
  };

  const handleDelete = async (id: string, e: React.MouseEvent) => {
    e.stopPropagation();

    const shouldDelete = await requestConfirm({
      title: 'Delete playlist?',
      message: 'This will remove the playlist and keep the tracks in your library.',
      confirmLabel: 'Delete playlist',
      tone: 'danger',
    });

    if (!shouldDelete) {
      return;
    }

    try {
      await deletePlaylist(id);
      if (currentPlaylist?.id === id) {
        setCurrentPlaylist(null);
      }
    } catch (error) {
      console.error('Failed to delete playlist', error);
      showToast({
        title: 'Delete failed',
        message: 'Could not delete the playlist.',
        tone: 'error',
      });
    }
  };

  const getPlaylistTracks = (trackIds: string[]) => {
    return tracks.filter(t => trackIds.includes(t.id));
  };

  return (
    <div className="w-72 bg-[#0a0a0a] border-r border-[#2a2a2a] flex flex-col">
      <div className="p-6 border-b border-[#2a2a2a]">
        <h2 className="text-xs font-semibold text-[#737373] tracking-widest uppercase mb-4">Library</h2>

        {showInput ? (
          <div className="flex gap-2">
            <input
              type="text"
              value={newPlaylistName}
              onChange={(e) => setNewPlaylistName(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleCreate()}
              placeholder="Playlist name"
              className="flex-1 px-3 py-2 bg-[#1a1a1a] text-white rounded-lg text-sm border border-[#2a2a2a] focus:border-blue-500 focus:outline-none"
              autoFocus
            />
            <button
              onClick={handleCreate}
              className="px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700 active:scale-95"
            >
              Add
            </button>
          </div>
        ) : (
          <button
            onClick={() => setShowInput(true)}
            className="w-full flex items-center justify-center gap-2 px-4 py-2.5 bg-[#1a1a1a] hover:bg-[#2a2a2a] text-white rounded-lg text-sm font-medium border border-[#2a2a2a] hover:border-[#3a3a3a] active:scale-[0.98]"
          >
            <Plus size={16} />
            New Playlist
          </button>
        )}
      </div>

      <div className="flex-1 overflow-y-auto py-2">
        <div
          onClick={() => setCurrentPlaylist(null)}
          className={`mx-3 mb-1 px-4 py-3 cursor-pointer rounded-lg transition-all ${
            currentPlaylist === null
              ? 'bg-[#1a1a1a] border border-[#3a3a3a]'
              : 'hover:bg-[#121212] border border-transparent'
          }`}
        >
          <div className="font-medium text-white truncate text-sm">{tracks.length === 0 ? 'Library' : 'All Tracks'}</div>
          <div className="text-xs text-[#737373] mt-0.5">{tracks.length} {tracks.length === 1 ? 'track' : 'tracks'}</div>
        </div>

        {playlists.length > 0 && (
          <div className="px-6 py-2 mt-2">
            <div className="text-xs font-semibold text-[#737373] tracking-widest uppercase">Playlists</div>
          </div>
        )}

        {playlists.map((playlist) => {
          const playlistTracks = getPlaylistTracks(playlist.trackIds);
          const isEditing = editingId === playlist.id;

          return (
            <div
              key={playlist.id}
              onClick={() => !isEditing && setCurrentPlaylist(playlist)}
              className={`mx-3 mb-1 px-4 py-3 cursor-pointer rounded-lg transition-all group ${
                currentPlaylist?.id === playlist.id
                  ? 'bg-[#1a1a1a] border border-[#3a3a3a]'
                  : 'hover:bg-[#121212] border border-transparent'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex-1 min-w-0">
                  {isEditing ? (
                    <div className="flex items-center gap-2" onClick={(e) => e.stopPropagation()}>
                      <input
                        type="text"
                        value={editingName}
                        onChange={(e) => setEditingName(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            void submitRename(playlist.id);
                          } else if (e.key === 'Escape') {
                            setEditingId(null);
                          }
                        }}
                        className="flex-1 bg-[#2a2a2a] text-white px-3 py-1.5 rounded-lg text-sm border border-blue-500 focus:outline-none"
                        autoFocus
                      />
                      <button
                        onClick={() => void submitRename(playlist.id)}
                        className="p-1.5 text-[#737373] hover:text-green-500 rounded transition-colors"
                      >
                        <Check size={16} />
                      </button>
                      <button
                        onClick={() => setEditingId(null)}
                        className="p-1.5 text-[#737373] hover:text-red-500 rounded transition-colors"
                      >
                        <X size={16} />
                      </button>
                    </div>
                  ) : (
                    <>
                      <div className="font-medium text-white truncate text-sm">{playlist.name}</div>
                      <div className="text-xs text-[#737373] mt-0.5">{playlistTracks.length} {playlistTracks.length === 1 ? 'track' : 'tracks'}</div>
                    </>
                  )}
                </div>
                {!isEditing && (
                  <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        setEditingId(playlist.id);
                        setEditingName(playlist.name);
                      }}
                      className="p-1.5 text-[#737373] hover:text-blue-500 rounded transition-colors"
                      title="Rename"
                    >
                      <Edit2 size={14} />
                    </button>
                    <button
                      onClick={(e) => handleDelete(playlist.id, e)}
                      className="p-1.5 text-[#737373] hover:text-red-500 rounded transition-colors"
                      title="Delete"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
