import test from 'node:test';
import assert from 'node:assert/strict';

import { calculateEffectScore, summarizeFeedbackForContent } from '../src/utils/scoring';
import { Feedback } from '../src/types';

test('normalizes content effect score to 0-100 using listen-again on a 4 point scale', () => {
  const score = calculateEffectScore({
    averageSleepEase: 4,
    averageMorningRecovery: 3,
    averageListenAgain: 3,
  });

  assert.equal(score, 91.25);
});

test('summarizes feedback for one content item', () => {
  const feedbacks: Feedback[] = [
    { id: 'f1', sessionId: 's1', sleepEase: 4, morningRecovery: 3, listenAgain: 3, createdAt: '2026-05-01T00:00:00.000Z' },
    { id: 'f2', sessionId: 's2', sleepEase: 2, morningRecovery: 2, listenAgain: 1, createdAt: '2026-05-02T00:00:00.000Z' },
  ];

  const summary = summarizeFeedbackForContent('rain-low', feedbacks);

  assert.equal(summary.contentId, 'rain-low');
  assert.equal(summary.totalSessions, 2);
  assert.equal(summary.averageSleepEase, 3);
  assert.equal(summary.averageMorningRecovery, 2.5);
  assert.equal(summary.averageListenAgain, 2);
  assert.equal(summary.effectScore, 68.54);
});
