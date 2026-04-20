import { Track, Playlist } from '../types';

const DB_NAME = 'MusicPlayerDB';
const DB_VERSION = 1;
const TRACKS_STORE = 'tracks';
const PLAYLISTS_STORE = 'playlists';
const FILES_STORE = 'files';

type StoredFile = {
  id: string;
  blob: Blob;
};

const promisifyRequest = <T>(request: IDBRequest<T>): Promise<T> =>
  new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error('IndexedDB request failed'));
  });

const waitForTransaction = (transaction: IDBTransaction): Promise<void> =>
  new Promise((resolve, reject) => {
    transaction.oncomplete = () => resolve();
    transaction.onerror = () => reject(transaction.error ?? new Error('IndexedDB transaction failed'));
    transaction.onabort = () => reject(transaction.error ?? new Error('IndexedDB transaction was aborted'));
  });

export class StorageService {
  private db: IDBDatabase | null = null;
  private initPromise: Promise<IDBDatabase> | null = null;

  async init(): Promise<void> {
    await this.ensureDb();
  }

  private ensureDb(): Promise<IDBDatabase> {
    if (this.db) {
      return Promise.resolve(this.db);
    }

    if (typeof indexedDB === 'undefined') {
      return Promise.reject(new Error('IndexedDB is not available in this environment'));
    }

    if (this.initPromise) {
      return this.initPromise;
    }

    this.initPromise = new Promise((resolve, reject) => {
      const request = indexedDB.open(DB_NAME, DB_VERSION);

      request.onerror = () => {
        this.initPromise = null;
        reject(request.error ?? new Error('Failed to open IndexedDB'));
      };

      request.onsuccess = () => {
        this.db = request.result;
        resolve(request.result);
      };

      request.onupgradeneeded = (event) => {
        const db = (event.target as IDBOpenDBRequest).result;

        if (!db.objectStoreNames.contains(TRACKS_STORE)) {
          db.createObjectStore(TRACKS_STORE, { keyPath: 'id' });
        }
        if (!db.objectStoreNames.contains(PLAYLISTS_STORE)) {
          db.createObjectStore(PLAYLISTS_STORE, { keyPath: 'id' });
        }
        if (!db.objectStoreNames.contains(FILES_STORE)) {
          db.createObjectStore(FILES_STORE, { keyPath: 'id' });
        }
      };
    });

    return this.initPromise;
  }

  async saveTracks(tracks: Track[]): Promise<void> {
    const db = await this.ensureDb();
    const tx = db.transaction(TRACKS_STORE, 'readwrite');
    const store = tx.objectStore(TRACKS_STORE);
    tracks.forEach((track) => store.put(track));
    await waitForTransaction(tx);
  }

  async getTracks(): Promise<Track[]> {
    const db = await this.ensureDb();
    const tx = db.transaction(TRACKS_STORE, 'readonly');
    const store = tx.objectStore(TRACKS_STORE);
    return promisifyRequest(store.getAll());
  }

  async deleteTrack(id: string): Promise<void> {
    const db = await this.ensureDb();
    const tx = db.transaction(TRACKS_STORE, 'readwrite');
    tx.objectStore(TRACKS_STORE).delete(id);
    await waitForTransaction(tx);
  }

  async savePlaylists(playlists: Playlist[]): Promise<void> {
    const db = await this.ensureDb();
    const tx = db.transaction(PLAYLISTS_STORE, 'readwrite');
    const store = tx.objectStore(PLAYLISTS_STORE);
    playlists.forEach((playlist) => store.put(playlist));
    await waitForTransaction(tx);
  }

  async getPlaylists(): Promise<Playlist[]> {
    const db = await this.ensureDb();
    const tx = db.transaction(PLAYLISTS_STORE, 'readonly');
    const store = tx.objectStore(PLAYLISTS_STORE);
    return promisifyRequest(store.getAll());
  }

  async deletePlaylist(id: string): Promise<void> {
    const db = await this.ensureDb();
    const tx = db.transaction(PLAYLISTS_STORE, 'readwrite');
    tx.objectStore(PLAYLISTS_STORE).delete(id);
    await waitForTransaction(tx);
  }

  async saveFile(id: string, blob: Blob): Promise<void> {
    const db = await this.ensureDb();
    const tx = db.transaction(FILES_STORE, 'readwrite');
    tx.objectStore(FILES_STORE).put({ id, blob });
    await waitForTransaction(tx);
  }

  async getFile(id: string): Promise<Blob | null> {
    const db = await this.ensureDb();
    const tx = db.transaction(FILES_STORE, 'readonly');
    const result = await promisifyRequest<StoredFile | undefined>(tx.objectStore(FILES_STORE).get(id));
    return result?.blob || null;
  }

  async deleteFile(id: string): Promise<void> {
    const db = await this.ensureDb();
    const tx = db.transaction(FILES_STORE, 'readwrite');
    tx.objectStore(FILES_STORE).delete(id);
    await waitForTransaction(tx);
  }
}
