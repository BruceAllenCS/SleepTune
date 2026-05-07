export type HealthPermissionState = 'NOT_DETERMINED' | 'AUTHORIZED' | 'DENIED' | 'UNAVAILABLE';

export type NativeHealthKitModule = {
  isAvailable(): Promise<boolean>;
  requestAuthorization(): Promise<{ permissionState: HealthPermissionState }>;
  getAuthorizationSummary(): Promise<{ permissionState: HealthPermissionState }>;
  getSleepSamples(startIso: string, endIso: string): Promise<Record<string, string>[]>;
  saveMindfulSession(startIso: string, endIso: string, sessionId: string): Promise<void>;
};

export type NativeWatchBridgeModule = {
  isSupported(): Promise<boolean>;
  activate(): Promise<boolean>;
  publishContext(context: Record<string, unknown>): Promise<void>;
  getPendingCommands(): Promise<Record<string, unknown>[]>;
  clearCommand(id: string): Promise<void>;
};
