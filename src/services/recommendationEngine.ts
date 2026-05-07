import {
  ContentEffectScore,
  ContentItem,
  Feedback,
  Recommendation,
  SleepSession,
  StopMode,
  UserProfile,
  soundTypeLabels,
  HealthSleepSummary,
} from '../types';
import { formatSleepSummaryReason } from './healthKitDataService';

function byScoreDesc(a: ContentEffectScore, b: ContentEffectScore): number {
  return b.effectScore - a.effectScore || b.totalSessions - a.totalSessions;
}

function matchGoalScore(content: ContentItem, profile: UserProfile): number {
  const preference = profile.preferredSoundTypes.includes(content.type) ? 3 : 0;
  const goal = content.recommendedFor.some((item) => profile.sleepGoal.includes(item)) ? 2 : 0;
  const lowRisk = content.arousalRisk === 'LOW' ? 2 : content.arousalRisk === 'MEDIUM' ? 1 : 0;
  return preference + goal + lowRisk;
}

function findInitialContent(profile: UserProfile, contents: ContentItem[]): ContentItem | undefined {
  const audioContents = contents.filter((item) => item.delivery === 'AUDIO');

  if (profile.sleepGoal.includes('RELAX_ANXIETY')) {
    const breathing = audioContents.find((item) => item.type === 'BREATHING');
    if (breathing) return breathing;
  }

  const preferredLowRisk = audioContents
    .filter((item) => profile.preferredSoundTypes.includes(item.type) && item.arousalRisk === 'LOW')
    .sort((a, b) => matchGoalScore(b, profile) - matchGoalScore(a, profile))[0];
  if (preferredLowRisk) return preferredLowRisk;

  return audioContents.find((item) => item.type === 'RAIN') ?? audioContents.find((item) => item.type === 'PINK_NOISE');
}

function findExplorationContent(
  topContent: ContentItem,
  contents: ContentItem[],
  sessions: SleepSession[],
): ContentItem | undefined {
  const sessionCounts = new Map<string, number>();
  sessions.forEach((session) => {
    sessionCounts.set(session.contentId, (sessionCounts.get(session.contentId) ?? 0) + 1);
  });

  return contents
    .filter((item) => item.type === topContent.type && item.id !== topContent.id)
    .sort((a, b) => (sessionCounts.get(a.id) ?? 0) - (sessionCounts.get(b.id) ?? 0))[0];
}

export function createRecommendation(
  profile: UserProfile,
  contents: ContentItem[],
  sessions: SleepSession[],
  feedbacks: Feedback[],
  effectScores: ContentEffectScore[],
  healthSleepSummary?: HealthSleepSummary | null,
): Recommendation {
  const fallback = contents[0];
  if (!fallback) {
    throw new Error('No content available for recommendation');
  }

  const shouldAvoidAllNight = profile.sleepGoal.includes('AVOID_ALL_NIGHT_AUDIO');
  const timerMinutes = profile.defaultTimerMinutes || (shouldAvoidAllNight ? 30 : 45);
  const fadeOutEnabled = shouldAvoidAllNight || profile.defaultFadeOutEnabled;
  const stopMode: StopMode = profile.smartStopEnabled ? 'SMART_STOP' : fadeOutEnabled ? 'FADE_OUT' : 'TIMER';

  if (!feedbacks.length || !effectScores.length) {
    const content = findInitialContent(profile, contents) ?? fallback;
    const reason = profile.preferredSoundTypes.length
      ? `你选择了${profile.preferredSoundTypes.map((type) => soundTypeLabels[type]).join('、')}偏好，这个内容唤醒风险较低，适合今晚先试。`
      : '还没有历史反馈，先从稳定、低唤醒风险的声音开始。';

    const healthContext = profile.appleHealthEnabled && healthSleepSummary
      ? ` ${formatSleepSummaryReason(healthSleepSummary)}`
      : '';

    return { content, timerMinutes, fadeOutEnabled, stopMode, reason: `${reason}${healthContext}` };
  }

  const rankedScores = [...effectScores].filter((score) => score.totalSessions > 0).sort(byScoreDesc);
  const topScore = rankedScores[0];
  const topContent = contents.find((item) => item.id === topScore?.contentId) ?? fallback;

  const sameTypeCandidate = findExplorationContent(topContent, contents, sessions);
  const playedTypes = new Set(sessions.map((session) => contents.find((item) => item.id === session.contentId)?.type).filter(Boolean));
  const newTypeCandidate = contents.find((item) => !playedTypes.has(item.type));
  const completedSessionCount = sessions.filter((session) => session.completed).length;

  let content = topContent;
  let reason = `历史反馈显示「${topContent.title}」当前效果分最高，今晚优先推荐继续使用。`;

  if (completedSessionCount % 10 === 7 && sameTypeCandidate) {
    content = sameTypeCandidate;
    reason = `你最近对${soundTypeLabels[topContent.type]}的反馈较好，今晚尝试同类型内容来继续积累数据。`;
  } else if (completedSessionCount % 10 === 9 && newTypeCandidate) {
    content = newTypeCandidate;
    reason = `已有反馈在积累，今晚探索一种新声音类型，帮助找到更稳定的选择。`;
  }

  const healthContext = profile.appleHealthEnabled && healthSleepSummary
    ? ` ${formatSleepSummaryReason(healthSleepSummary)}`
    : '';

  return { content, timerMinutes, fadeOutEnabled, stopMode, reason: `${reason}${healthContext}` };
}
