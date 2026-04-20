export class AudioService {
  private audioContext: AudioContext | null = null;
  private audioElement: HTMLAudioElement | null = null;
  private sourceNode: MediaElementAudioSourceNode | null = null;
  private gainNode: GainNode | null = null;

  constructor() {
    if (typeof window !== 'undefined') {
      this.audioContext = new AudioContext();
      this.audioElement = new Audio();
      this.gainNode = this.audioContext.createGain();
      this.sourceNode = this.audioContext.createMediaElementSource(this.audioElement);
      this.sourceNode.connect(this.gainNode);
      this.gainNode.connect(this.audioContext.destination);
    }
  }

  async load(url: string): Promise<void> {
    if (!this.audioElement) return;
    this.audioElement.src = url;
    await this.audioElement.load();
  }

  async play(): Promise<void> {
    if (!this.audioElement || !this.audioContext) return;
    if (this.audioContext.state === 'suspended') {
      await this.audioContext.resume();
    }
    await this.audioElement.play();
  }

  pause(): void {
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
    this.gainNode?.disconnect();
    this.audioContext?.close();
  }
}
