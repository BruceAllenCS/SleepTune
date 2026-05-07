import test from 'node:test';
import assert from 'node:assert/strict';

import {
  reduceWatchCommand,
  WatchSessionState,
} from '../src/services/watchConnectivityProtocol';

const state: WatchSessionState = {
  activeSessionId: null,
  playbackState: 'IDLE',
  elapsedSeconds: 0,
  pendingFeedbackSessionId: null,
  lastCommandId: null,
};

test('starts a recommended session from Watch when no session is active', () => {
  const result = reduceWatchCommand(state, {
    id: 'cmd-1',
    type: 'START_RECOMMENDED_SESSION',
    createdAt: '2026-05-07T00:00:00.000Z',
  });

  assert.equal(result.nextState.playbackState, 'PLAYING');
  assert.equal(result.effect.type, 'START_RECOMMENDED_SESSION');
});

test('ignores duplicate Watch commands by command id', () => {
  const first = reduceWatchCommand(state, {
    id: 'cmd-1',
    type: 'START_RECOMMENDED_SESSION',
    createdAt: '2026-05-07T00:00:00.000Z',
  });
  const second = reduceWatchCommand(first.nextState, {
    id: 'cmd-1',
    type: 'START_RECOMMENDED_SESSION',
    createdAt: '2026-05-07T00:00:00.000Z',
  });

  assert.equal(second.effect.type, 'NOOP');
  assert.equal(second.nextState.playbackState, 'PLAYING');
});
