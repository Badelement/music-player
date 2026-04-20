import { Track } from '../types';

type ParsedTags = {
  title?: string;
  artist?: string;
  album?: string;
  picture?: unknown;
};

type MediaTagsModule = {
  read: (
    file: File,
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
  async parseFile(file: File): Promise<Omit<Track, 'id' | 'fileUrl' | 'coverUrl'>> {
    const tags = await this.extractTags(file);
    const duration = await this.getDuration(file);

    return {
      title: tags.title || file.name.replace(/\.[^/.]+$/, ''),
      artist: tags.artist || 'Unknown Artist',
      album: tags.album || 'Unknown Album',
      duration,
      addedAt: Date.now(),
    };
  }

  private async extractTags(file: File): Promise<ParsedTags> {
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

  private getDuration(file: File): Promise<number> {
    return new Promise((resolve) => {
      const audio = new Audio();
      audio.onloadedmetadata = () => {
        resolve(audio.duration);
        URL.revokeObjectURL(audio.src);
      };
      audio.onerror = () => resolve(0);
      audio.src = URL.createObjectURL(file);
    });
  }

  validateFile(file: File): boolean {
    const supportedFormats = ['audio/mpeg', 'audio/wav', 'audio/ogg', 'audio/mp4', 'audio/m4a'];
    return supportedFormats.includes(file.type) || file.name.match(/\.(mp3|wav|ogg|m4a)$/i) !== null;
  }
}
