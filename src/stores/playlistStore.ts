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
  reorderTracks: (playlistId: string, fromIndex: number, toIndex: number) => Promise<void>;
  addTrackToPlaylist: (playlistId: string, trackId: string) => Promise<void>;
  removeTrackFromPlaylist: (playlistId: string, trackId: string) => Promise<void>;
  removeTrackFromAllPlaylists: (trackId: string) => Promise<void>;
  setCurrentPlaylist: (playlist: Playlist | null) => void;
}

const storageService = new StorageService();
const syncCurrentPlaylist = (playlists: Playlist[], currentPlaylist: Playlist | null) =>
  currentPlaylist ? playlists.find((playlist) => playlist.id === currentPlaylist.id) ?? null : null;

export const usePlaylistStore = create<PlaylistState>((set, get) => ({
  playlists: [],
  currentPlaylist: null,

  loadPlaylists: async () => {
    await storageService.init();
    const playlists = await storageService.getPlaylists();
    set({ playlists, currentPlaylist: syncCurrentPlaylist(playlists, get().currentPlaylist) });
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
    set({ playlists, currentPlaylist: syncCurrentPlaylist(playlists, get().currentPlaylist) });
    await storageService.savePlaylists(playlists);
  },

  deletePlaylist: async (id: string) => {
    await storageService.deletePlaylist(id);
    const playlists = get().playlists.filter((playlist) => playlist.id !== id);
    const currentPlaylist = get().currentPlaylist?.id === id
      ? null
      : syncCurrentPlaylist(playlists, get().currentPlaylist);

    set({ playlists, currentPlaylist });
  },

  renamePlaylist: async (id: string, name: string) => {
    const playlists = get().playlists.map((playlist) =>
      playlist.id === id ? { ...playlist, name, updatedAt: Date.now() } : playlist
    );
    set({ playlists, currentPlaylist: syncCurrentPlaylist(playlists, get().currentPlaylist) });
    await storageService.savePlaylists(playlists);
  },

  reorderTracks: async (playlistId: string, fromIndex: number, toIndex: number) => {
    const playlist = get().playlists.find((p) => p.id === playlistId);
    if (!playlist) return;

    const newTrackIds = [...playlist.trackIds];
    const [movedId] = newTrackIds.splice(fromIndex, 1);
    newTrackIds.splice(toIndex, 0, movedId);

    const playlists = get().playlists.map((p) =>
      p.id === playlistId ? { ...p, trackIds: newTrackIds, updatedAt: Date.now() } : p
    );
    set({ playlists, currentPlaylist: syncCurrentPlaylist(playlists, get().currentPlaylist) });
    await storageService.savePlaylists(playlists);
  },

  addTrackToPlaylist: async (playlistId: string, trackId: string) => {
    const playlists = get().playlists.map((playlist) =>
      playlist.id === playlistId
        ? {
            ...playlist,
            trackIds: playlist.trackIds.includes(trackId) ? playlist.trackIds : [...playlist.trackIds, trackId],
            updatedAt: Date.now(),
          }
        : playlist
    );
    set({ playlists, currentPlaylist: syncCurrentPlaylist(playlists, get().currentPlaylist) });
    await storageService.savePlaylists(playlists);
  },

  removeTrackFromPlaylist: async (playlistId: string, trackId: string) => {
    const playlists = get().playlists.map((playlist) =>
      playlist.id === playlistId
        ? { ...playlist, trackIds: playlist.trackIds.filter((id) => id !== trackId), updatedAt: Date.now() }
        : playlist
    );
    set({ playlists, currentPlaylist: syncCurrentPlaylist(playlists, get().currentPlaylist) });
    await storageService.savePlaylists(playlists);
  },

  removeTrackFromAllPlaylists: async (trackId: string) => {
    const playlists = get().playlists.map((playlist) =>
      playlist.trackIds.includes(trackId)
        ? { ...playlist, trackIds: playlist.trackIds.filter((id) => id !== trackId), updatedAt: Date.now() }
        : playlist
    );

    set({ playlists, currentPlaylist: syncCurrentPlaylist(playlists, get().currentPlaylist) });
    await storageService.savePlaylists(playlists);
  },

  setCurrentPlaylist: (playlist) => set({
    currentPlaylist: playlist ? get().playlists.find((item) => item.id === playlist.id) ?? playlist : null,
  }),
}));
