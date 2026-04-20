import { create } from 'zustand';
import { Playlist } from '../types';
import { StorageService } from '../services/StorageService';

interface PlaylistState {
  playlists: Playlist[];
  currentPlaylist: Playlist | null;

  loadPlaylists: () => Promise<void>;
  createPlaylist: (name: string) => Promise<void>;
  deletePlaylist: (id: string) => Promise<void>;
  renamePlaylist: (id: string, name: string) => Promise<void>;
  addTrackToPlaylist: (playlistId: string, trackId: string) => Promise<void>;
  removeTrackFromPlaylist: (playlistId: string, trackId: string) => Promise<void>;
  setCurrentPlaylist: (playlist: Playlist | null) => void;
}

const storageService = new StorageService();

export const usePlaylistStore = create<PlaylistState>((set, get) => ({
  playlists: [],
  currentPlaylist: null,

  loadPlaylists: async () => {
    await storageService.init();
    const playlists = await storageService.getPlaylists();
    set({ playlists });
  },

  createPlaylist: async (name: string) => {
    const playlist: Playlist = {
      id: `${Date.now()}-${Math.random()}`,
      name,
      trackIds: [],
      createdAt: Date.now(),
      updatedAt: Date.now(),
    };

    const playlists = [...get().playlists, playlist];
    set({ playlists });
    await storageService.savePlaylists(playlists);
  },

  deletePlaylist: async (id: string) => {
    await storageService.deletePlaylist(id);
    set({ playlists: get().playlists.filter(p => p.id !== id) });
  },

  renamePlaylist: async (id: string, name: string) => {
    const playlists = get().playlists.map(p =>
      p.id === id ? { ...p, name, updatedAt: Date.now() } : p
    );
    set({ playlists });
    await storageService.savePlaylists(playlists);
  },

  addTrackToPlaylist: async (playlistId: string, trackId: string) => {
    const playlists = get().playlists.map(p =>
      p.id === playlistId
        ? { ...p, trackIds: [...p.trackIds, trackId], updatedAt: Date.now() }
        : p
    );
    set({ playlists });
    await storageService.savePlaylists(playlists);
  },

  removeTrackFromPlaylist: async (playlistId: string, trackId: string) => {
    const playlists = get().playlists.map(p =>
      p.id === playlistId
        ? { ...p, trackIds: p.trackIds.filter(id => id !== trackId), updatedAt: Date.now() }
        : p
    );
    set({ playlists });
    await storageService.savePlaylists(playlists);
  },

  setCurrentPlaylist: (playlist) => set({ currentPlaylist: playlist }),
}));
