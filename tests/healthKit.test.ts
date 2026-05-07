import test from 'node:test';
import assert from 'node:assert/strict';

import {
  normalizeHealthSleepSamples,
  summarizeHealthSleep,
} from '../src/services/healthKitDataService';
import { HealthSleepSample } from '../src/types';

const samples: HealthSleepSample[] = [
  {
    id: 'hk-1',
    source: 'Apple Watch',
    startDate: '2026-05-06T22:40:00.000Z',
    endDate: '2026-05-06T23:00:00.000Z',
    value: 'IN_BED',
    createdAt: '2026-05-07T00:00:00.000Z',
  },
  {
    id: 'hk-2',
    source: 'Apple Watch',
    startDate: '2026-05-06T23:00:00.000Z',
    endDate: '2026-05-07T05:30:00.000Z',
    value: 'ASLEEP',
    createdAt: '2026-05-07T00:00:00.000Z',
  },
  {
    id: 'hk-3',
    source: 'Apple Watch',
    startDate: '2026-05-07T02:10:00.000Z',
    endDate: '2026-05-07T02:25:00.000Z',
    value: 'AWAKE',
    createdAt: '2026-05-07T00:00:00.000Z',
  },
  {
    id: 'hk-2',
    source: 'Apple Watch',
    startDate: '2026-05-06T23:00:00.000Z',
    endDate: '2026-05-07T05:30:00.000Z',
    value: 'ASLEEP',
    createdAt: '2026-05-07T00:00:00.000Z',
  },
];

test('normalizes HealthKit sleep samples by id and chronological order', () => {
  const normalized = normalizeHealthSleepSamples(samples);

  assert.equal(normalized.length, 3);
  assert.deepEqual(normalized.map((sample) => sample.id), ['hk-1', 'hk-2', 'hk-3']);
});

test('summarizes HealthKit sleep duration without treating in-bed time as asleep', () => {
  const summary = summarizeHealthSleep(samples);

  assert.equal(summary.totalAsleepMinutes, 390);
  assert.equal(summary.inBedMinutes, 20);
  assert.equal(summary.awakeMinutes, 15);
  assert.equal(summary.awakeEpisodeCount, 1);
});
