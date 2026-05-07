export type SleepGoal =
  | 'FALL_ASLEEP_FASTER'
  | 'REDUCE_NIGHT_AWAKENING'
  | 'RELAX_ANXIETY'
  | 'AVOID_ALL_NIGHT_AUDIO'
  | 'BUILD_SLEEP_ROUTINE';

export type SoundType =
  | 'RAIN'
  | 'WHITE_NOISE'
  | 'PINK_NOISE'
  | 'BROWN_NOISE'
  | 'OCEAN'
  | 'FOREST'
  | 'LIGHT_MUSIC'
  | 'BREATHING';

export type StopMode = 'MANUAL' | 'TIMER' | 'FADE_OUT' | 'SMART_STOP';

export type ArousalRisk = 'LOW' | 'MEDIUM' | 'HIGH';

export type ContentDelivery = 'AUDIO' | 'EXTERNAL_VIDEO';

export type ExternalPlatform = 'BILIBILI';

export type HealthPermissionState =
  | 'NOT_DETERMINED'
  | 'AUTHORIZED'
  | 'DENIED'
  | 'UNAVAILABLE';

export type HealthSleepValue =
  | 'IN_BED'
  | 'ASLEEP'
  | 'ASLEEP_CORE'
  | 'ASLEEP_DEEP'
  | 'ASLEEP_REM'
  | 'AWAKE'
  | 'UNKNOWN';

export type UserProfile = {
  id: string;
  onboardingCompleted: boolean;
  sleepGoal: SleepGoal[];
  usualBedTime: string;
  usualWakeTime: string;
  preferredSoundTypes: SoundType[];
  smartStopEnabled: boolean;
  defaultTimerMinutes: number;
  defaultFadeOutEnabled: boolean;
  appleHealthEnabled: boolean;
  healthWriteRelaxationEnabled: boolean;
  lastHealthSyncAt?: string;
  createdAt: string;
  updatedAt: string;
};

export type ContentItem = {
  id: string;
  title: string;
  type: SoundType;
  delivery: ContentDelivery;
  tags: string[];
  description: string;
  durationMinutes: number;
  recommendedFor: SleepGoal[];
  arousalRisk: ArousalRisk;
  audioUri: string;
  externalUrl?: string;
  externalPlatform?: ExternalPlatform;
  isPremium: boolean;
};

export type SleepSession = {
  id: string;
  contentId: string;
  startedAt: string;
  endedAt?: string;
  plannedDurationMinutes: number;
  actualDurationSeconds: number;
  stopMode: StopMode;
  fadeOutEnabled: boolean;
  smartStopTriggered: boolean;
  completed: boolean;
  feedbackId?: string;
  createdAt: string;
};

export type Feedback = {
  id: string;
  sessionId: string;
  sleepEase: number;
  morningRecovery: number;
  listenAgain: number;
  createdAt: string;
};

export type ContentEffectScore = {
  contentId: string;
  totalSessions: number;
  averageSleepEase: number;
  averageMorningRecovery: number;
  averageListenAgain: number;
  effectScore: number;
  updatedAt: string;
};

export type HealthSleepSample = {
  id: string;
  source: string;
  startDate: string;
  endDate: string;
  value: HealthSleepValue;
  createdAt: string;
};

export type HealthSleepSummary = {
  totalAsleepMinutes: number;
  inBedMinutes: number;
  awakeMinutes: number;
  awakeEpisodeCount: number;
};

export type HealthSyncStatus = {
  id: 'apple-health';
  permissionState: HealthPermissionState;
  lastSyncedAt?: string;
  lastError?: string;
  updatedAt: string;
};

export type Recommendation = {
  content: ContentItem;
  timerMinutes: number;
  fadeOutEnabled: boolean;
  stopMode: StopMode;
  reason: string;
};

export type StartSessionOptions = {
  plannedDurationMinutes: number;
  fadeOutEnabled: boolean;
  stopMode: StopMode;
};

export type FeedbackInput = Pick<Feedback, 'sleepEase' | 'morningRecovery' | 'listenAgain'>;

export const sleepGoalLabels: Record<SleepGoal, string> = {
  FALL_ASLEEP_FASTER: '更快入睡',
  REDUCE_NIGHT_AWAKENING: '减少夜间醒来',
  RELAX_ANXIETY: '睡前放松焦虑',
  AVOID_ALL_NIGHT_AUDIO: '避免整夜播放',
  BUILD_SLEEP_ROUTINE: '建立睡前习惯',
};

export const soundTypeLabels: Record<SoundType, string> = {
  RAIN: '雨声',
  WHITE_NOISE: '白噪音',
  PINK_NOISE: '粉噪音',
  BROWN_NOISE: '棕噪音',
  OCEAN: '海浪',
  FOREST: '森林',
  LIGHT_MUSIC: '轻音乐',
  BREATHING: '呼吸引导',
};

export const contentDeliveryLabels: Record<ContentDelivery, string> = {
  AUDIO: '本地音频',
  EXTERNAL_VIDEO: '外部视频',
};

export const externalPlatformLabels: Record<ExternalPlatform, string> = {
  BILIBILI: 'B站',
};

export const stopModeLabels: Record<StopMode, string> = {
  MANUAL: '手动停止',
  TIMER: '定时停止',
  FADE_OUT: '渐弱停止',
  SMART_STOP: '疑似入睡后渐弱',
};
