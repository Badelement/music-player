import { Track } from '../types';

type ParsedPicture = {
  data: number[] | Uint8Array;
  format: string;
};

type ParsedTags = {
  title?: string;
  artist?: string;
  album?: string;
  picture?: ParsedPicture;
  lyrics?: string | { lyrics?: string };
};

type MediaTagsModule = {
  read: (
    file: Blob,
    callbacks: {
      onSuccess: (tag: { tags: ParsedTags }) => void;
      onError: () => void;
    }
  ) => void;
};

let jsMediaTagsPromise: Promise<MediaTagsModule> | null = null;

const loadJsMediaTags = async (): Promise<MediaTagsModule> => {
  if (typeof window === 'undefined') {
    throw new Error('Media tag parsing is only available in the browser.');
  }

  if (!jsMediaTagsPromise) {
    jsMediaTagsPromise = import('jsmediatags/dist/jsmediatags.min.js').then(
      (module) => (module.default ?? module) as MediaTagsModule
    );
  }

  return jsMediaTagsPromise;
};

export class FileService {
  async parseFile(file: File): Promise<{
    metadata: Omit<Track, 'id' | 'fileUrl'>;
    lyrics?: string;
  }> {
    const tags = await this.extractTags(file);
    const duration = await this.getDuration(file);
    const coverUrl = tags.picture ? await this.pictureToDataUrl(tags.picture) : undefined;
    const lyrics = this.extractLyrics(tags.lyrics);

    return {
      metadata: {
        title: tags.title || file.name.replace(/\.[^/.]+$/, ''),
        artist: tags.artist || 'Unknown Artist',
        album: tags.album || 'Unknown Album',
        coverUrl,
        duration,
        addedAt: Date.now(),
      },
      lyrics,
    };
  }

  async extractArtworkAndLyrics(file: Blob): Promise<{
    coverUrl?: string;
    lyrics?: string;
  }> {
    const tags = await this.extractTags(file);

    return {
      coverUrl: tags.picture ? await this.pictureToDataUrl(tags.picture) : undefined,
      lyrics: this.extractLyrics(tags.lyrics),
    };
  }

  private async extractTags(file: Blob): Promise<ParsedTags> {
    try {
      const jsmediatags = await loadJsMediaTags();

      return await new Promise((resolve) => {
        jsmediatags.read(file, {
          onSuccess: (tag) => {
            resolve({
              title: tag.tags.title,
              artist: tag.tags.artist,
              album: tag.tags.album,
              picture: tag.tags.picture,
            });
          },
          onError: () => {
            resolve({});
          },
        });
      });
    } catch {
      return {};
    }
  }

  private getDuration(file: Blob): Promise<number> {
    return new Promise((resolve) => {
      const audio = new Audio();
      const objectUrl = URL.createObjectURL(file);

      audio.onloadedmetadata = () => {
        resolve(audio.duration);
        URL.revokeObjectURL(objectUrl);
      };
      audio.onerror = () => {
        URL.revokeObjectURL(objectUrl);
        resolve(0);
      };
      audio.src = objectUrl;
    });
  }

  private pictureToDataUrl(picture: ParsedPicture): Promise<string | undefined> {
    if (typeof window === 'undefined') {
      return Promise.resolve(undefined);
    }

    return new Promise((resolve) => {
      const reader = new FileReader();
      const bytes = picture.data instanceof Uint8Array ? picture.data : new Uint8Array(picture.data);
      const arrayBuffer = new Uint8Array(Array.from(bytes)).buffer;
      const blob = new Blob([arrayBuffer], { type: picture.format || 'image/jpeg' });

      reader.onload = () => {
        resolve(typeof reader.result === 'string' ? reader.result : undefined);
      };
      reader.onerror = () => resolve(undefined);
      reader.readAsDataURL(blob);
    });
  }

  private extractLyrics(rawLyrics?: string | { lyrics?: string }) {
    if (typeof rawLyrics === 'string') {
      const trimmedLyrics = rawLyrics.trim();
      return trimmedLyrics || undefined;
    }

    if (rawLyrics && typeof rawLyrics === 'object' && typeof rawLyrics.lyrics === 'string') {
      const trimmedLyrics = rawLyrics.lyrics.trim();
      return trimmedLyrics || undefined;
    }

    return undefined;
  }

  validateFile(file: File): boolean {
    const supportedFormats = ['audio/mpeg', 'audio/wav', 'audio/ogg', 'audio/mp4', 'audio/m4a'];
    return supportedFormats.includes(file.type) || file.name.match(/\.(mp3|wav|ogg|m4a)$/i) !== null;
  }
}
