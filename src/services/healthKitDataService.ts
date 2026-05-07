import { HealthSleepSample, HealthSleepSummary, HealthSleepValue } from '../types';

const ASLEEP_VALUES = new Set<HealthSleepValue>([
  'ASLEEP',
  'ASLEEP_CORE',
  'ASLEEP_DEEP',
  'ASLEEP_REM',
]);

function minutesBetween(startIso: string, endIso: string): number {
  const start = new Date(startIso).getTime();
  const end = new Date(endIso).getTime();
  if (!Number.isFinite(start) || !Number.isFinite(end) || end <= start) {
    throw new Error(`Invalid HealthKit sample interval: ${startIso} - ${endIso}`);
  }
  return Math.round((end - start) / 60000);
}

export function normalizeHealthSleepSamples(samples: HealthSleepSample[]): HealthSleepSample[] {
  const byId = new Map<string, HealthSleepSample>();
  samples.forEach((sample) => {
    if (!sample.id) {
      throw new Error('HealthKit sleep sample is missing id');
    }
    byId.set(sample.id, sample);
  });

  return [...byId.values()].sort(
    (a, b) => new Date(a.startDate).getTime() - new Date(b.startDate).getTime(),
  );
}

export function summarizeHealthSleep(samples: HealthSleepSample[]): HealthSleepSummary {
  return normalizeHealthSleepSamples(samples).reduce<HealthSleepSummary>(
    (summary, sample) => {
      const minutes = minutesBetween(sample.startDate, sample.endDate);
      if (ASLEEP_VALUES.has(sample.value)) {
        summary.totalAsleepMinutes += minutes;
      } else if (sample.value === 'IN_BED') {
        summary.inBedMinutes += minutes;
      } else if (sample.value === 'AWAKE') {
        summary.awakeMinutes += minutes;
        summary.awakeEpisodeCount += 1;
      }
      return summary;
    },
    {
      totalAsleepMinutes: 0,
      inBedMinutes: 0,
      awakeMinutes: 0,
      awakeEpisodeCount: 0,
    },
  );
}

export function formatSleepSummaryReason(summary: HealthSleepSummary): string {
  if (summary.totalAsleepMinutes <= 0) {
    return 'Apple Health 暂无可用睡眠时长，今晚仍按你的反馈推荐。';
  }
  const hours = Math.floor(summary.totalAsleepMinutes / 60);
  const minutes = summary.totalAsleepMinutes % 60;
  const duration = hours > 0 ? `${hours} 小时 ${minutes} 分钟` : `${minutes} 分钟`;
  return `Apple Health 显示最近睡眠约 ${duration}，夜间醒来 ${summary.awakeEpisodeCount} 次；推荐仍以你的内容反馈为主。`;
}
