import { Accelerometer } from 'expo-sensors';

type MotionSample = {
  x: number;
  y: number;
  z: number;
  timestamp: number;
};

class SensorService {
  private subscription: { remove: () => void } | null = null;
  private samples: MotionSample[] = [];

  startMotionTracking(): void {
    try {
      Accelerometer.setUpdateInterval(1000);
      this.subscription = Accelerometer.addListener((sample) => {
        this.samples.push({ ...sample, timestamp: Date.now() });
        const cutoff = Date.now() - 10 * 60 * 1000;
        this.samples = this.samples.filter((item) => item.timestamp >= cutoff).slice(-600);
      });
    } catch {
      this.subscription = null;
      this.samples = [];
    }
  }

  stopMotionTracking(): void {
    this.subscription?.remove();
    this.subscription = null;
    this.samples = [];
  }

  getRecentMotionScore(): number {
    if (this.samples.length < 2) return 0;
    let total = 0;
    for (let index = 1; index < this.samples.length; index += 1) {
      const prev = this.samples[index - 1];
      const current = this.samples[index];
      total += Math.abs(current.x - prev.x) + Math.abs(current.y - prev.y) + Math.abs(current.z - prev.z);
    }
    return total / (this.samples.length - 1);
  }
}

export const sensorService = new SensorService();
