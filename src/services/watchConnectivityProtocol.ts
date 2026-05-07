import { FeedbackInput } from '../types';

export type WatchPlaybackState = 'IDLE' | 'PLAYING' | 'PAUSED' | 'STOPPED';

export type WatchSessionState = {
  activeSessionId: string | null;
  playbackState: WatchPlaybackState;
  elapsedSeconds: number;
  pendingFeedbackSessionId: string | null;
  lastCommandId: string | null;
};

export type WatchCommand =
  | { id: string; type: 'START_RECOMMENDED_SESSION'; createdAt: string }
  | { id: string; type: 'PAUSE_OR_RESUME'; createdAt: string }
  | { id: string; type: 'STOP_SESSION'; createdAt: string }
  | { id: string; type: 'SUBMIT_FEEDBACK'; createdAt: string; sessionId: string; feedback: FeedbackInput };

export type WatchCommandEffect =
  | { type: 'START_RECOMMENDED_SESSION' }
  | { type: 'PAUSE_SESSION' }
  | { type: 'RESUME_SESSION' }
  | { type: 'STOP_SESSION' }
  | { type: 'SUBMIT_FEEDBACK'; sessionId: string; feedback: FeedbackInput }
  | { type: 'NOOP'; reason: string };

export type WatchCommandResult = {
  nextState: WatchSessionState;
  effect: WatchCommandEffect;
};

export function reduceWatchCommand(
  state: WatchSessionState,
  command: WatchCommand,
): WatchCommandResult {
  if (state.lastCommandId === command.id) {
    return {
      nextState: state,
      effect: { type: 'NOOP', reason: 'Duplicate Watch command ignored' },
    };
  }

  const withCommand = { ...state, lastCommandId: command.id };

  switch (command.type) {
    case 'START_RECOMMENDED_SESSION':
      if (state.playbackState === 'PLAYING' || state.playbackState === 'PAUSED') {
        return {
          nextState: withCommand,
          effect: { type: 'NOOP', reason: 'A session is already active' },
        };
      }
      return {
        nextState: { ...withCommand, playbackState: 'PLAYING' },
        effect: { type: 'START_RECOMMENDED_SESSION' },
      };

    case 'PAUSE_OR_RESUME':
      if (state.playbackState === 'PLAYING') {
        return {
          nextState: { ...withCommand, playbackState: 'PAUSED' },
          effect: { type: 'PAUSE_SESSION' },
        };
      }
      if (state.playbackState === 'PAUSED') {
        return {
          nextState: { ...withCommand, playbackState: 'PLAYING' },
          effect: { type: 'RESUME_SESSION' },
        };
      }
      return {
        nextState: withCommand,
        effect: { type: 'NOOP', reason: 'No active session to pause or resume' },
      };

    case 'STOP_SESSION':
      if (state.playbackState === 'IDLE' || state.playbackState === 'STOPPED') {
        return {
          nextState: withCommand,
          effect: { type: 'NOOP', reason: 'No active session to stop' },
        };
      }
      return {
        nextState: { ...withCommand, playbackState: 'STOPPED' },
        effect: { type: 'STOP_SESSION' },
      };

    case 'SUBMIT_FEEDBACK':
      return {
        nextState: { ...withCommand, pendingFeedbackSessionId: null },
        effect: {
          type: 'SUBMIT_FEEDBACK',
          sessionId: command.sessionId,
          feedback: command.feedback,
        },
      };
  }
}
