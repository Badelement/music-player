export const EQ_BANDS = [
  { frequency: 32, label: '32Hz' },
  { frequency: 64, label: '64Hz' },
  { frequency: 125, label: '125Hz' },
  { frequency: 250, label: '250Hz' },
  { frequency: 500, label: '500Hz' },
  { frequency: 1000, label: '1kHz' },
  { frequency: 2000, label: '2kHz' },
  { frequency: 4000, label: '4kHz' },
  { frequency: 8000, label: '8kHz' },
  { frequency: 16000, label: '16kHz' },
] as const;

export type EqualizerBands = number[];

export class AudioService {
  private audioContext: AudioContext | null = null;
  private audioElement: HTMLAudioElement | null = null;
  private sourceNode: MediaElementAudioSourceNode | null = null;
  private gainNode: GainNode | null = null;
  private eqFilters: BiquadFilterNode[] = [];
  private playPromise: Promise<void> | null = null;

  constructor() {
    if (typeof window !== 'undefined') {
      this.audioContext = new AudioContext();
      this.audioElement = new Audio();
      this.gainNode = this.audioContext.createGain();
      this.sourceNode = this.audioContext.createMediaElementSource(this.audioElement);

      this.eqFilters = EQ_BANDS.map((band, index) => {
        const filter = this.audioContext!.createBiquadFilter();
        filter.type = index === 0 ? 'lowshelf' : index === EQ_BANDS.length - 1 ? 'highshelf' : 'peaking';
        filter.frequency.value = band.frequency;
        filter.Q.value = 1;
        filter.gain.value = 0;
        return filter;
      });

      let previousNode: AudioNode = this.sourceNode;
      for (const filter of this.eqFilters) {
        previousNode.connect(filter);
        previousNode = filter;
      }
      previousNode.connect(this.gainNode);
      this.gainNode.connect(this.audioContext.destination);
    }
  }

  async load(url: string): Promise<void> {
    if (!this.audioElement) return;
    await this.pause();

    await new Promise<void>((resolve, reject) => {
      if (!this.audioElement) {
        resolve();
        return;
      }

      const audioElement = this.audioElement;

      const cleanup = () => {
        audioElement.removeEventListener('loadedmetadata', handleLoaded);
        audioElement.removeEventListener('error', handleError);
      };

      const handleLoaded = () => {
        cleanup();
        resolve();
      };

      const handleError = () => {
        cleanup();
        reject(new Error(`Failed to load audio: ${url}`));
      };

      audioElement.addEventListener('loadedmetadata', handleLoaded);
      audioElement.addEventListener('error', handleError);
      audioElement.src = url;
      audioElement.load();
    });
  }

  async play(): Promise<void> {
    if (!this.audioElement || !this.audioContext) return;

    if (this.playPromise) {
      await this.playPromise.catch(() => {});
    }

    if (this.audioContext.state === 'suspended') {
      await this.audioContext.resume();
    }

    try {
      this.playPromise = this.audioElement.play();
      await this.playPromise;
    } finally {
      this.playPromise = null;
    }
  }

  async pause(): Promise<void> {
    if (this.playPromise) {
      await this.playPromise.catch(() => {});
      this.playPromise = null;
    }
    this.audioElement?.pause();
  }

  seek(time: number): void {
    if (this.audioElement) {
      this.audioElement.currentTime = time;
    }
  }

  setVolume(volume: number): void {
    if (this.gainNode) {
      this.gainNode.gain.value = volume;
    }
  }

  setPlaybackRate(rate: number): void {
    if (this.audioElement) {
      this.audioElement.playbackRate = Math.max(0.25, Math.min(2, rate));
    }
  }

  getPlaybackRate(): number {
    return this.audioElement?.playbackRate || 1;
  }

  setEqualizerBand(bandIndex: number, gain: number): void {
    if (this.eqFilters[bandIndex]) {
      this.eqFilters[bandIndex].gain.value = Math.max(-12, Math.min(12, gain));
    }
  }

  setEqualizerBands(gains: number[]): void {
    gains.forEach((gain, index) => {
      if (this.eqFilters[index]) {
        this.eqFilters[index].gain.value = Math.max(-12, Math.min(12, gain));
      }
    });
  }

  getEqualizerBands(): number[] {
    return this.eqFilters.map(filter => filter.gain.value);
  }

  getCurrentTime(): number {
    return this.audioElement?.currentTime || 0;
  }

  getDuration(): number {
    return this.audioElement?.duration || 0;
  }

  onTimeUpdate(callback: (time: number) => void): void {
    if (this.audioElement) {
      this.audioElement.ontimeupdate = () => callback(this.getCurrentTime());
    }
  }

  onEnded(callback: () => void): void {
    if (this.audioElement) {
      this.audioElement.onended = callback;
    }
  }

  destroy(): void {
    this.audioElement?.pause();
    this.sourceNode?.disconnect();
    this.eqFilters.forEach(filter => filter.disconnect());
    this.gainNode?.disconnect();
    this.audioContext?.close();
  }
}

export const audioService = new AudioService();
