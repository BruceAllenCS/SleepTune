import test from 'node:test';
import assert from 'node:assert/strict';

import { evaluateSmartStop } from '../src/services/sleepStopEngine';
import { UserProfile } from '../src/types';

const profile: UserProfile = {
  id: 'local-user',
  onboardingCompleted: true,
  sleepGoal: ['FALL_ASLEEP_FASTER'],
  usualBedTime: '23:00',
  usualWakeTime: '07:00',
  preferredSoundTypes: ['RAIN'],
  smartStopEnabled: true,
  defaultTimerMinutes: 30,
  defaultFadeOutEnabled: true,
  appleHealthEnabled: false,
  healthWriteRelaxationEnabled: false,
  createdAt: '2026-05-01T00:00:00.000Z',
  updatedAt: '2026-05-01T00:00:00.000Z',
};

test('enters suspected sleep only when the full smart stop rule set is satisfied', () => {
  const result = evaluateSmartStop({
    sessionStartedAt: new Date('2026-05-04T23:05:00+08:00').toISOString(),
    now: new Date('2026-05-04T23:25:00+08:00').toISOString(),
    userProfile: profile,
    lastUserInteractionAt: new Date('2026-05-04T23:10:00+08:00').toISOString(),
    motionScore: 0.01,
    audioPlayedSeconds: 20 * 60,
    smartStopEnabled: true,
  });

  assert.equal(result.shouldEnterSuspectedSleep, true);
  assert.match(result.reason, /疑似入睡/);
});

test('does not enter suspected sleep before 15 minutes of playback', () => {
  const result = evaluateSmartStop({
    sessionStartedAt: new Date('2026-05-04T23:05:00+08:00').toISOString(),
    now: new Date('2026-05-04T23:16:00+08:00').toISOString(),
    userProfile: profile,
    lastUserInteractionAt: new Date('2026-05-04T23:00:00+08:00').toISOString(),
    motionScore: 0.01,
    audioPlayedSeconds: 10 * 60,
    smartStopEnabled: true,
  });

  assert.equal(result.shouldEnterSuspectedSleep, false);
  assert.match(result.reason, /播放未满/);
});
