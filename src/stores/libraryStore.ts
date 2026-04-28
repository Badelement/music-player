import { create } from 'zustand';
import { Track } from '../types';
import { StorageService } from '../services/StorageService';
import type { FileService as FileServiceType } from '../services/FileService';
import { usePlayerStore } from './playerStore';
import { usePlaylistStore } from './playlistStore';
import { useLyricsStore } from './lyricsStore';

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
      const hydratedTracks = await Promise.all(
        storedTracks.map(async (track) => {
          const file = await storageService.getFile(track.id);

          return {
            track,
            file,
          };
        })
      );

      const missingTrackIds = hydratedTracks
        .filter(({ file }) => !file)
        .map(({ track }) => track.id);

      const fileService = await getFileService();
      const lyricsStore = useLyricsStore.getState();
      let tracksDidChange = false;

      const tracks = await Promise.all(
        hydratedTracks.flatMap(async ({ track, file }) => {
          if (!file) {
            return [];
          }

          let nextTrack: Track = {
            ...track,
            fileUrl: URL.createObjectURL(file),
          };

          if (!track.coverUrl || !lyricsStore.lyricsByTrackId[track.id]) {
            const supplementalData = await fileService.extractArtworkAndLyrics(file);

            if (!track.coverUrl && supplementalData.coverUrl) {
              nextTrack = {
                ...nextTrack,
                coverUrl: supplementalData.coverUrl,
              };
              tracksDidChange = true;
            }

            if (!lyricsStore.lyricsByTrackId[track.id] && supplementalData.lyrics) {
              lyricsStore.setLyrics(track.id, supplementalData.lyrics);
            }
          }

          return [nextTrack];
        })
      ).then((trackGroups) => trackGroups.flat());

      if (missingTrackIds.length > 0) {
        const playlistStore = usePlaylistStore.getState();
        tracksDidChange = true;

        for (const id of missingTrackIds) {
          await storageService.deleteTrack(id);
          await storageService.deleteFile(id);
          await playlistStore.removeTrackFromAllPlaylists(id);
        }
      }

      if (tracksDidChange) {
        await storageService.saveTracks(tracks);
      }

      get().tracks.forEach(revokeTrackUrl);
      set({ tracks, isLoading: false });
    } catch {
      set({ isLoading: false });
      console.error('Failed to load tracks');
    }
  },

  addTrack: async (file: File) => {
    console.log('[LibraryStore] Starting to add track:', file.name, file.type, file.size);

    const fileService = await getFileService();
    console.log('[LibraryStore] FileService loaded');

    if (!fileService.validateFile(file)) {
      console.error('[LibraryStore] File validation failed');
      throw new Error('Unsupported file format');
    }
    console.log('[LibraryStore] File validated');

    const parsedFile = await fileService.parseFile(file);
    console.log('[LibraryStore] Metadata parsed:', parsedFile.metadata);

    const id = `${Date.now()}-${Math.random()}`;
    const fileUrl = URL.createObjectURL(file);
    console.log('[LibraryStore] Created blob URL:', fileUrl);

    await storageService.saveFile(id, file);
    console.log('[LibraryStore] File saved to IndexedDB');

    const track: Track = {
      id,
      ...parsedFile.metadata,
      fileUrl,
    };

    const tracks = [...get().tracks, track];
    set({ tracks });
    console.log('[LibraryStore] Track added to state, total tracks:', tracks.length);

    if (parsedFile.lyrics) {
      useLyricsStore.getState().setLyrics(id, parsedFile.lyrics);
    }

    await storageService.saveTracks(tracks);
    console.log('[LibraryStore] Tracks metadata saved to IndexedDB');
  },

  deleteTrack: async (id: string) => {
    const trackToDelete = get().tracks.find((track) => track.id === id);
    await storageService.deleteTrack(id);
    await storageService.deleteFile(id);
    usePlayerStore.getState().removeTrack(id);
    useLyricsStore.getState().removeLyrics(id);
    await usePlaylistStore.getState().removeTrackFromAllPlaylists(id);
    set({ tracks: get().tracks.filter(t => t.id !== id) });

    if (trackToDelete) {
      revokeTrackUrl(trackToDelete);
    }
  },
}));
