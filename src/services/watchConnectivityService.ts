import { requireNativeModule } from 'expo-modules-core';
import { Platform } from 'react-native';
import { FeedbackInput } from '../types';
import { WatchCommand, WatchPlaybackState } from './watchConnectivityProtocol';

type WatchContext = {
  recommendationTitle?: string;
  playbackState?: WatchPlaybackState;
  elapsedSeconds?: number;
  pendingFeedbackSessionId?: string | null;
};

type NativeWatchBridgeModule = {
  isSupported(): Promise<boolean>;
  activate(): Promise<boolean>;
  publishContext(context: WatchContext): Promise<void>;
  getPendingCommands(): Promise<unknown[]>;
  clearCommand(id: string): Promise<void>;
};

let nativeModule: NativeWatchBridgeModule | null | undefined;

function getNativeWatchBridgeModule(): NativeWatchBridgeModule | null {
  if (Platform.OS !== 'ios') return null;
  if (nativeModule !== undefined) return nativeModule;
  try {
    nativeModule = requireNativeModule<NativeWatchBridgeModule>('SleepTuneWatchBridge');
  } catch {
    nativeModule = null;
  }
  return nativeModule;
}

function isFeedbackInput(value: unknown): value is FeedbackInput {
  if (!value || typeof value !== 'object') return false;
  const feedback = value as Record<string, unknown>;
  return (
    typeof feedback.sleepEase === 'number' &&
    typeof feedback.morningRecovery === 'number' &&
    typeof feedback.listenAgain === 'number'
  );
}

function normalizeCommand(value: unknown): WatchCommand | null {
  if (!value || typeof value !== 'object') return null;
  const command = value as Record<string, unknown>;
  if (typeof command.id !== 'string' || typeof command.type !== 'string') return null;
  const createdAt = typeof command.createdAt === 'string' ? command.createdAt : new Date().toISOString();

  switch (command.type) {
    case 'START_RECOMMENDED_SESSION':
    case 'PAUSE_OR_RESUME':
    case 'STOP_SESSION':
      return { id: command.id, type: command.type, createdAt };
    case 'SUBMIT_FEEDBACK':
      if (typeof command.sessionId !== 'string' || !isFeedbackInput(command.feedback)) return null;
      return {
        id: command.id,
        type: 'SUBMIT_FEEDBACK',
        createdAt,
        sessionId: command.sessionId,
        feedback: command.feedback,
      };
    default:
      return null;
  }
}

export const watchConnectivityService = {
  async isSupported(): Promise<boolean> {
    const module = getNativeWatchBridgeModule();
    if (!module) return false;
    return module.isSupported();
  },

  async activate(): Promise<boolean> {
    const module = getNativeWatchBridgeModule();
    if (!module) return false;
    return module.activate();
  },

  async publishContext(context: WatchContext): Promise<void> {
    const module = getNativeWatchBridgeModule();
    if (!module) return;
    await module.activate();
    await module.publishContext(context);
  },

  async getPendingCommands(): Promise<WatchCommand[]> {
    const module = getNativeWatchBridgeModule();
    if (!module) return [];
    await module.activate();
    const commands = await module.getPendingCommands();
    return commands.map(normalizeCommand).filter((command): command is WatchCommand => Boolean(command));
  },

  async clearCommand(id: string): Promise<void> {
    const module = getNativeWatchBridgeModule();
    if (!module) return;
    await module.clearCommand(id);
  },
};
