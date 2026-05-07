import { requireNativeModule } from 'expo-modules-core';
import { Platform } from 'react-native';
import {
  HealthPermissionState,
  HealthSleepSample,
  HealthSyncStatus,
} from '../types';
import { nowIso } from '../utils/date';
import { normalizeHealthSleepSamples } from './healthKitDataService';

type NativeAuthorizationResult = {
  permissionState: HealthPermissionState;
};

type NativeHealthKitModule = {
  isAvailable(): Promise<boolean>;
  requestAuthorization(): Promise<NativeAuthorizationResult>;
  getAuthorizationSummary(): Promise<NativeAuthorizationResult>;
  getSleepSamples(startIso: string, endIso: string): Promise<HealthSleepSample[]>;
  saveMindfulSession(startIso: string, endIso: string, sessionId: string): Promise<void>;
};

let nativeModule: NativeHealthKitModule | null | undefined;

function getNativeHealthKitModule(): NativeHealthKitModule | null {
  if (Platform.OS !== 'ios') return null;
  if (nativeModule !== undefined) return nativeModule;
  try {
    nativeModule = requireNativeModule<NativeHealthKitModule>('SleepTuneHealthKit');
  } catch {
    nativeModule = null;
  }
  return nativeModule;
}

export const healthKitService = {
  async isAvailable(): Promise<boolean> {
    const module = getNativeHealthKitModule();
    if (!module) return false;
    return module.isAvailable();
  },

  async requestAuthorization(): Promise<HealthSyncStatus> {
    const module = getNativeHealthKitModule();
    if (!module) {
      return {
        id: 'apple-health',
        permissionState: 'UNAVAILABLE',
        lastError: 'HealthKit native module is unavailable on this build or platform.',
        updatedAt: nowIso(),
      };
    }
    const result = await module.requestAuthorization();
    return {
      id: 'apple-health',
      permissionState: result.permissionState,
      updatedAt: nowIso(),
    };
  },

  async getAuthorizationSummary(): Promise<HealthSyncStatus> {
    const module = getNativeHealthKitModule();
    if (!module) {
      return {
        id: 'apple-health',
        permissionState: 'UNAVAILABLE',
        lastError: 'HealthKit native module is unavailable on this build or platform.',
        updatedAt: nowIso(),
      };
    }
    const result = await module.getAuthorizationSummary();
    return {
      id: 'apple-health',
      permissionState: result.permissionState,
      updatedAt: nowIso(),
    };
  },

  async getSleepSamples(startIso: string, endIso: string): Promise<HealthSleepSample[]> {
    const module = getNativeHealthKitModule();
    if (!module) {
      throw new Error('HealthKit native module is unavailable on this build or platform.');
    }
    return normalizeHealthSleepSamples(await module.getSleepSamples(startIso, endIso));
  },

  async saveMindfulSession(startIso: string, endIso: string, sessionId: string): Promise<void> {
    const module = getNativeHealthKitModule();
    if (!module) {
      throw new Error('HealthKit native module is unavailable on this build or platform.');
    }
    await module.saveMindfulSession(startIso, endIso, sessionId);
  },
};
