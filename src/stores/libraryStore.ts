import { create } from 'zustand';
import { Track } from '../types';
import { StorageService } from '../services/StorageService';
import type { FileService as FileServiceType } from '../services/FileService';
import { usePlayerStore } from './playerStore';
import { usePlaylistStore } from './playlistStore';

interface LibraryState {
  tracks: Track[];
  isLoading: boolean;

  loadTracks: () => Promise<void>;
  addTrack: (file: File) => Promise<void>;
  deleteTrack: (id: string) => Promise<void>;
}

const storageService = new StorageService();
let fileServicePromise: Promise<FileServiceType> | null = null;

const revokeTrackUrl = (track: Track) => {
  if (track.fileUrl.startsWith('blob:')) {
    URL.revokeObjectURL(track.fileUrl);
  }
};

const getFileService = () => {
  if (!fileServicePromise) {
    // Delay loading browser-only metadata parsing until a user uploads a file.
    fileServicePromise = import('../services/FileService').then(({ FileService }) => new FileService());
  }

  return fileServicePromise;
};

export const useLibraryStore = create<LibraryState>((set, get) => ({
  tracks: [],
  isLoading: false,

  loadTracks: async () => {
    set({ isLoading: true });

    try {
      const storedTracks = await storageService.getTracks();
      const tracks = await Promise.all(
        storedTracks.map(async (track) => {
          const file = await storageService.getFile(track.id);

          if (!file) {
            return track;
          }

          return {
            ...track,
            fileUrl: URL.createObjectURL(file),
          };
        })
      );

      get().tracks.forEach(revokeTrackUrl);
      set({ tracks, isLoading: false });
    } catch {
      set({ isLoading: false });
      console.error('Failed to load tracks');
    }
  },

  addTrack: async (file: File) => {
    const fileService = await getFileService();

    if (!fileService.validateFile(file)) {
      throw new Error('Unsupported file format');
    }

    const metadata = await fileService.parseFile(file);
    const id = `${Date.now()}-${Math.random()}`;
    const fileUrl = URL.createObjectURL(file);

    await storageService.saveFile(id, file);

    const track: Track = {
      id,
      ...metadata,
      fileUrl,
    };

    const tracks = [...get().tracks, track];
    set({ tracks });
    await storageService.saveTracks(tracks);
  },

  deleteTrack: async (id: string) => {
    const trackToDelete = get().tracks.find((track) => track.id === id);
    await storageService.deleteTrack(id);
    await storageService.deleteFile(id);
    usePlayerStore.getState().removeTrack(id);
    await usePlaylistStore.getState().removeTrackFromAllPlaylists(id);
    set({ tracks: get().tracks.filter(t => t.id !== id) });

    if (trackToDelete) {
      revokeTrackUrl(trackToDelete);
    }
  },
}));
