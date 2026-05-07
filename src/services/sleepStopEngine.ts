import { UserProfile } from '../types';

export type SmartStopInput = {
  sessionStartedAt: string;
  now: string;
  userProfile: UserProfile;
  lastUserInteractionAt: string;
  motionScore: number;
  audioPlayedSeconds: number;
  smartStopEnabled: boolean;
};

export type SmartStopResult = {
  shouldEnterSuspectedSleep: boolean;
  reason: string;
};

const STILLNESS_THRESHOLD = 0.035;
const TEN_MINUTES_MS = 10 * 60 * 1000;
const FIFTEEN_MINUTES_SECONDS = 15 * 60;
const SIX_HOURS_MS = 6 * 60 * 60 * 1000;

function bedTimeFor(now: Date, usualBedTime: string): Date {
  const [hours, minutes] = usualBedTime.split(':').map(Number);
  const candidate = new Date(now);
  candidate.setHours(hours || 0, minutes || 0, 0, 0);
  if (candidate.getTime() - now.getTime() > SIX_HOURS_MS) {
    candidate.setDate(candidate.getDate() - 1);
  }
  return candidate;
}

function isWithinBedWindow(now: Date, usualBedTime: string): boolean {
  const bed = bedTimeFor(now, usualBedTime);
  const diff = now.getTime() - bed.getTime();
  return diff >= 0 && diff <= SIX_HOURS_MS;
}

export function evaluateSmartStop(input: SmartStopInput): SmartStopResult {
  if (!input.smartStopEnabled || !input.userProfile.smartStopEnabled) {
    return { shouldEnterSuspectedSleep: false, reason: '智能停止未开启' };
  }

  if (input.audioPlayedSeconds < FIFTEEN_MINUTES_SECONDS) {
    return { shouldEnterSuspectedSleep: false, reason: '播放未满 15 分钟' };
  }

  const now = new Date(input.now);
  if (!isWithinBedWindow(now, input.userProfile.usualBedTime)) {
    return { shouldEnterSuspectedSleep: false, reason: '当前不在常见睡眠时间窗口内' };
  }

  const lastInteraction = new Date(input.lastUserInteractionAt);
  if (now.getTime() - lastInteraction.getTime() < TEN_MINUTES_MS) {
    return { shouldEnterSuspectedSleep: false, reason: '用户最近仍有操作' };
  }

  if (input.motionScore >= STILLNESS_THRESHOLD) {
    return { shouldEnterSuspectedSleep: false, reason: '手机仍有明显移动' };
  }

  return {
    shouldEnterSuspectedSleep: true,
    reason: '已满足睡眠时间、低移动和无操作条件，进入疑似入睡状态',
  };
}
