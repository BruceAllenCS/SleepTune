import { ContentEffectScore, Feedback } from '../types';

type ScoreInput = {
  averageSleepEase: number;
  averageMorningRecovery: number;
  averageListenAgain: number;
};

const round2 = (value: number) => Math.round(value * 100) / 100;

export function calculateEffectScore(input: ScoreInput): number {
  const listenAgainNormalized = (input.averageListenAgain / 3) * 4;
  const raw =
    input.averageSleepEase * 0.4 +
    input.averageMorningRecovery * 0.35 +
    listenAgainNormalized * 0.25;
  return round2((raw / 4) * 100);
}

export function summarizeFeedbackForContent(
  contentId: string,
  feedbacks: Feedback[],
): ContentEffectScore {
  const totalSessions = feedbacks.length;
  const averageSleepEase = totalSessions
    ? round2(feedbacks.reduce((sum, item) => sum + item.sleepEase, 0) / totalSessions)
    : 0;
  const averageMorningRecovery = totalSessions
    ? round2(feedbacks.reduce((sum, item) => sum + item.morningRecovery, 0) / totalSessions)
    : 0;
  const averageListenAgain = totalSessions
    ? round2(feedbacks.reduce((sum, item) => sum + item.listenAgain, 0) / totalSessions)
    : 0;

  return {
    contentId,
    totalSessions,
    averageSleepEase,
    averageMorningRecovery,
    averageListenAgain,
    effectScore: calculateEffectScore({
      averageSleepEase,
      averageMorningRecovery,
      averageListenAgain,
    }),
    updatedAt: new Date().toISOString(),
  };
}
