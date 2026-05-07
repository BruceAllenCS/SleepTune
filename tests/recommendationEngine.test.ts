import test from 'node:test';
import assert from 'node:assert/strict';

import { mockContents } from '../src/data/mockContents';
import { createRecommendation } from '../src/services/recommendationEngine';
import { ContentEffectScore, UserProfile } from '../src/types';

const profile: UserProfile = {
  id: 'local-user',
  onboardingCompleted: true,
  sleepGoal: ['AVOID_ALL_NIGHT_AUDIO'],
  usualBedTime: '23:00',
  usualWakeTime: '07:00',
  preferredSoundTypes: ['RAIN', 'PINK_NOISE'],
  smartStopEnabled: true,
  defaultTimerMinutes: 30,
  defaultFadeOutEnabled: true,
  appleHealthEnabled: false,
  healthWriteRelaxationEnabled: false,
  createdAt: '2026-05-01T00:00:00.000Z',
  updatedAt: '2026-05-01T00:00:00.000Z',
};

test('uses low-risk preferred content before feedback exists', () => {
  const recommendation = createRecommendation(profile, mockContents, [], [], []);

  assert.equal(recommendation.content.type, 'RAIN');
  assert.equal(recommendation.content.delivery, 'AUDIO');
  assert.equal(recommendation.fadeOutEnabled, true);
  assert.equal(recommendation.timerMinutes, 30);
  assert.match(recommendation.reason, /偏好/);
});

test('starts anxiety onboarding recommendations with local audio before external videos', () => {
  const titleSortedContents = [...mockContents].sort((a, b) => a.title.localeCompare(b.title));
  const recommendation = createRecommendation(
    { ...profile, sleepGoal: ['RELAX_ANXIETY'], preferredSoundTypes: ['BREATHING'] },
    titleSortedContents,
    [],
    [],
    [],
  );

  assert.equal(recommendation.content.id, 'breathing-478');
  assert.equal(recommendation.content.delivery, 'AUDIO');
});

test('uses the strongest content score after feedback exists', () => {
  const scores: ContentEffectScore[] = [
    { contentId: 'rain-low', totalSessions: 3, averageSleepEase: 2, averageMorningRecovery: 2, averageListenAgain: 2, effectScore: 55, updatedAt: '2026-05-01T00:00:00.000Z' },
    { contentId: 'brown-deep', totalSessions: 3, averageSleepEase: 4, averageMorningRecovery: 4, averageListenAgain: 3, effectScore: 100, updatedAt: '2026-05-02T00:00:00.000Z' },
  ];

  const recommendation = createRecommendation(profile, mockContents, [], [{ id: 'f1', sessionId: 's1', sleepEase: 4, morningRecovery: 4, listenAgain: 3, createdAt: '2026-05-02T00:00:00.000Z' }], scores);

  assert.equal(recommendation.content.id, 'brown-deep');
  assert.match(recommendation.reason, /历史反馈/);
});

test('includes HealthKit sleep context in the recommendation reason without changing top scored content', () => {
  const scores: ContentEffectScore[] = [
    { contentId: 'rain-low', totalSessions: 3, averageSleepEase: 4, averageMorningRecovery: 4, averageListenAgain: 3, effectScore: 100, updatedAt: '2026-05-02T00:00:00.000Z' },
    { contentId: 'brown-deep', totalSessions: 3, averageSleepEase: 2, averageMorningRecovery: 2, averageListenAgain: 1, effectScore: 40, updatedAt: '2026-05-02T00:00:00.000Z' },
  ];

  const recommendation = createRecommendation(
    { ...profile, appleHealthEnabled: true },
    mockContents,
    [],
    [{ id: 'f1', sessionId: 's1', sleepEase: 4, morningRecovery: 4, listenAgain: 3, createdAt: '2026-05-02T00:00:00.000Z' }],
    scores,
    { totalAsleepMinutes: 345, awakeEpisodeCount: 3, inBedMinutes: 30, awakeMinutes: 20 },
  );

  assert.equal(recommendation.content.id, 'rain-low');
  assert.match(recommendation.reason, /Apple Health/);
});

test('can recommend an external Bilibili video when it has the strongest feedback score', () => {
  const scores: ContentEffectScore[] = [
    { contentId: 'rain-low', totalSessions: 3, averageSleepEase: 3, averageMorningRecovery: 3, averageListenAgain: 2, effectScore: 75, updatedAt: '2026-05-02T00:00:00.000Z' },
    { contentId: 'bili-rain-sleep', totalSessions: 3, averageSleepEase: 4, averageMorningRecovery: 4, averageListenAgain: 3, effectScore: 100, updatedAt: '2026-05-03T00:00:00.000Z' },
  ];

  const recommendation = createRecommendation(
    profile,
    mockContents,
    [],
    [{ id: 'f1', sessionId: 's1', sleepEase: 4, morningRecovery: 4, listenAgain: 3, createdAt: '2026-05-03T00:00:00.000Z' }],
    scores,
  );

  assert.equal(recommendation.content.id, 'bili-rain-sleep');
  assert.equal(recommendation.content.delivery, 'EXTERNAL_VIDEO');
});
