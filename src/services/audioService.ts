import { createAudioPlayer, setAudioModeAsync, type AudioPlayer } from 'expo-audio';
import { ContentItem } from '../types';

export type AudioServiceStatus = {
  isLoaded: boolean;
  isPlaying: boolean;
  currentTime: number;
  duration: number;
  volume: number;
};

class AudioService {
  private player: AudioPlayer | null = null;
  private fadeTimer: ReturnType<typeof setInterval> | null = null;
  private volume = 1;

  async configure(): Promise<void> {
    try {
      await setAudioModeAsync({
        playsInSilentMode: true,
        shouldPlayInBackground: true,
        interruptionMode: 'doNotMix',
      });
    } catch {
      // Background audio setup can fail on web/simulators. Playback still works in foreground.
    }
  }

  async load(content: ContentItem): Promise<void> {
    if (!content.audioUri) {
      throw new Error('该内容暂时没有可播放音频');
    }

    await this.unload();
    await this.configure();
    this.player = createAudioPlayer({ uri: content.audioUri });
    this.volume = 1;
    this.player.volume = 1;
  }

  play(): void {
    this.player?.play();
  }

  pause(): void {
    this.player?.pause();
  }

  async stop(): Promise<void> {
    this.clearFadeTimer();
    if (!this.player) return;
    this.player.pause();
    this.player.seekTo(0);
    await this.setVolume(1);
  }

  async setVolume(value: number): Promise<void> {
    this.volume = Math.max(0, Math.min(1, value));
    if (this.player) {
      this.player.volume = this.volume;
    }
  }

  async fadeOut(durationSeconds: number): Promise<void> {
    this.clearFadeTimer();
    if (!this.player) return;

    const steps = Math.max(1, durationSeconds);
    const startingVolume = this.volume;
    let currentStep = 0;

    await new Promise<void>((resolve) => {
      this.fadeTimer = setInterval(() => {
        currentStep += 1;
        const nextVolume = Math.max(0, startingVolume * (1 - currentStep / steps));
        void this.setVolume(nextVolume);

        if (currentStep >= steps) {
          this.clearFadeTimer();
          void this.stop().then(resolve);
        }
      }, 1000);
    });
  }

  getStatus(): AudioServiceStatus {
    const player = this.player;
    return {
      isLoaded: Boolean(player),
      isPlaying: Boolean(player?.playing),
      currentTime: player?.currentTime ?? 0,
      duration: player?.duration ?? 0,
      volume: this.volume,
    };
  }

  async unload(): Promise<void> {
    this.clearFadeTimer();
    if (this.player) {
      this.player.pause();
      this.player.release();
      this.player = null;
    }
    this.volume = 1;
  }

  private clearFadeTimer(): void {
    if (this.fadeTimer) {
      clearInterval(this.fadeTimer);
      this.fadeTimer = null;
    }
  }
}

export const audioService = new AudioService();
