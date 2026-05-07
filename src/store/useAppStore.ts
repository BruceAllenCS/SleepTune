import { create } from 'zustand';
import { mockContents } from '../data/mockContents';
import { runMigrations } from '../db/migrations';
import {
  clearAllLocalData,
  contentRepository,
  feedbackRepository,
  healthRepository,
  profileRepository,
  scoreRepository,
  sessionRepository,
} from '../db/repositories';
import { summarizeHealthSleep } from '../services/healthKitDataService';
import { healthKitService } from '../services/healthKitService';
import { createRecommendation } from '../services/recommendationEngine';
import { cancelAllNotifications, scheduleMorningFeedbackReminder } from '../services/notificationService';
import {
  ContentEffectScore,
  ContentItem,
  Feedback,
  FeedbackInput,
  HealthSleepSample,
  HealthSyncStatus,
  Recommendation,
  SleepSession,
  StartSessionOptions,
  UserProfile,
} from '../types';
import { createId, nowIso } from '../utils/date';

type AppState = {
  userProfile: UserProfile | null;
  contents: ContentItem[];
  sessions: SleepSession[];
  feedbacks: Feedback[];
  effectScores: ContentEffectScore[];
  healthSleepSamples: HealthSleepSample[];
  healthSyncStatus: HealthSyncStatus | null;
  currentRecommendation: Recommendation | null;
  isInitialized: boolean;
  isLoading: boolean;
  error: string | null;
  toast: string | null;
  initializeApp: () => Promise<void>;
  completeOnboarding: (
    profile: Omit<UserProfile, 'id' | 'onboardingCompleted' | 'appleHealthEnabled' | 'healthWriteRelaxationEnabled' | 'lastHealthSyncAt' | 'createdAt' | 'updatedAt'>
  ) => Promise<void>;
  updateUserProfile: (partial: Partial<UserProfile>) => Promise<void>;
  refreshRecommendation: () => void;
  startSession: (contentId: string, options: StartSessionOptions) => Promise<SleepSession>;
  completeSession: (sessionUpdate: Partial<SleepSession> & { id: string }) => Promise<void>;
  submitFeedback: (sessionId: string, feedbackInput: FeedbackInput) => Promise<void>;
  requestAppleHealthAuthorization: () => Promise<void>;
  syncAppleHealthSleepSamples: () => Promise<void>;
  clearAllData: () => Promise<void>;
  clearToast: () => void;
};

async function loadPersistedState() {
  const [userProfile, contents, sessions, feedbacks, effectScores, healthSleepSamples, healthSyncStatus] = await Promise.all([
    profileRepository.get(),
    contentRepository.getAll(),
    sessionRepository.getAll(),
    feedbackRepository.getAll(),
    scoreRepository.getAll(),
    healthRepository.getSleepSamples(),
    healthRepository.getSyncStatus(),
  ]);

  return { userProfile, contents, sessions, feedbacks, effectScores, healthSleepSamples, healthSyncStatus };
}

function recommendationFor(state: Pick<AppState, 'userProfile' | 'contents' | 'sessions' | 'feedbacks' | 'effectScores' | 'healthSleepSamples'>): Recommendation | null {
  if (!state.userProfile || !state.contents.length) return null;
  const healthSummary = state.userProfile.appleHealthEnabled && state.healthSleepSamples.length
    ? summarizeHealthSleep(state.healthSleepSamples)
    : null;
  return createRecommendation(state.userProfile, state.contents, state.sessions, state.feedbacks, state.effectScores, healthSummary);
}

export const useAppStore = create<AppState>((set, get) => ({
  userProfile: null,
  contents: [],
  sessions: [],
  feedbacks: [],
  effectScores: [],
  healthSleepSamples: [],
  healthSyncStatus: null,
  currentRecommendation: null,
  isInitialized: false,
  isLoading: false,
  error: null,
  toast: null,

  async initializeApp() {
    set({ isLoading: true, error: null });
    try {
      await runMigrations();
      const persisted = await loadPersistedState();
      const contents = persisted.contents.length ? persisted.contents : mockContents;
      const nextState = { ...persisted, contents };
      set({
        ...nextState,
        currentRecommendation: recommendationFor(nextState),
        isInitialized: true,
        isLoading: false,
      });
    } catch (error) {
      set({
        error: error instanceof Error ? error.message : '数据库初始化失败',
        isInitialized: true,
        isLoading: false,
      });
    }
  },

  async completeOnboarding(profileInput) {
    const now = nowIso();
    const profile: UserProfile = {
      ...profileInput,
      appleHealthEnabled: false,
      healthWriteRelaxationEnabled: false,
      id: 'local-user',
      onboardingCompleted: true,
      createdAt: now,
      updatedAt: now,
    };
    await profileRepository.save(profile);
    const state = { ...get(), userProfile: profile };
    set({ userProfile: profile, currentRecommendation: recommendationFor(state), toast: '偏好已保存' });
  },

  async updateUserProfile(partial) {
    const existing = get().userProfile;
    if (!existing) return;
    const updated = { ...existing, ...partial, updatedAt: nowIso() };
    await profileRepository.save(updated);
    const state = { ...get(), userProfile: updated };
    set({ userProfile: updated, currentRecommendation: recommendationFor(state), toast: '设置已更新' });
  },

  refreshRecommendation() {
    set((state) => ({ currentRecommendation: recommendationFor(state) }));
  },

  async startSession(contentId, options) {
    const now = nowIso();
    const session: SleepSession = {
      id: createId('session'),
      contentId,
      startedAt: now,
      plannedDurationMinutes: options.plannedDurationMinutes,
      actualDurationSeconds: 0,
      stopMode: options.stopMode,
      fadeOutEnabled: options.fadeOutEnabled,
      smartStopTriggered: false,
      completed: false,
      createdAt: now,
    };
    await sessionRepository.save(session);
    set((state) => ({ sessions: [session, ...state.sessions] }));
    return session;
  },

  async completeSession(sessionUpdate) {
    const existing = get().sessions.find((session) => session.id === sessionUpdate.id);
    if (!existing) return;
    const updated: SleepSession = {
      ...existing,
      ...sessionUpdate,
      endedAt: sessionUpdate.endedAt ?? nowIso(),
      completed: true,
    };
    await sessionRepository.save(updated);
    await scheduleMorningFeedbackReminder(updated.id);
    const profile = get().userProfile;
    if (profile?.appleHealthEnabled && profile.healthWriteRelaxationEnabled && updated.endedAt) {
      try {
        await healthKitService.saveMindfulSession(updated.startedAt, updated.endedAt, updated.id);
      } catch (error) {
        const status: HealthSyncStatus = {
          id: 'apple-health',
          permissionState: get().healthSyncStatus?.permissionState ?? 'UNAVAILABLE',
          lastSyncedAt: get().healthSyncStatus?.lastSyncedAt,
          lastError: error instanceof Error ? error.message : 'Apple Health 写入失败',
          updatedAt: nowIso(),
        };
        await healthRepository.saveSyncStatus(status);
        set({ healthSyncStatus: status });
      }
    }
    const sessions = get().sessions.map((session) => (session.id === updated.id ? updated : session));
    set({ sessions, toast: '已生成待反馈记录' });
  },

  async submitFeedback(sessionId, feedbackInput) {
    const now = nowIso();
    const feedback: Feedback = {
      id: createId('feedback'),
      sessionId,
      createdAt: now,
      ...feedbackInput,
    };
    await feedbackRepository.save(feedback);

    const session = get().sessions.find((item) => item.id === sessionId);
    const score = session ? await scoreRepository.recomputeForContent(session.contentId) : null;
    const persisted = await loadPersistedState();
    const effectScores = score
      ? [score, ...persisted.effectScores.filter((item) => item.contentId !== score.contentId)]
      : persisted.effectScores;
    const nextState = { ...persisted, effectScores };

    set({
      ...nextState,
      currentRecommendation: recommendationFor(nextState),
      toast: '反馈已完成，今晚推荐已更新',
    });
  },

  async requestAppleHealthAuthorization() {
    const status = await healthKitService.requestAuthorization();
    await healthRepository.saveSyncStatus(status);
    const profile = get().userProfile;
    if (!profile) {
      set({
        healthSyncStatus: status,
        toast: status.permissionState === 'AUTHORIZED' ? 'Apple Health 已连接' : 'Apple Health 未授权',
      });
      return;
    }

    const enabled = status.permissionState === 'AUTHORIZED';
    const updated = {
      ...profile,
      appleHealthEnabled: enabled,
      healthWriteRelaxationEnabled: enabled ? profile.healthWriteRelaxationEnabled : false,
      updatedAt: nowIso(),
    };
    await profileRepository.save(updated);
    const nextState = { ...get(), userProfile: updated, healthSyncStatus: status };
    set({
      userProfile: updated,
      healthSyncStatus: status,
      currentRecommendation: recommendationFor(nextState),
      toast: enabled ? 'Apple Health 已连接' : 'Apple Health 未授权',
    });
  },

  async syncAppleHealthSleepSamples() {
    const profile = get().userProfile;
    if (!profile?.appleHealthEnabled) {
      const status: HealthSyncStatus = {
        id: 'apple-health',
        permissionState: get().healthSyncStatus?.permissionState ?? 'NOT_DETERMINED',
        lastError: 'Apple Health 尚未连接',
        updatedAt: nowIso(),
      };
      await healthRepository.saveSyncStatus(status);
      set({ healthSyncStatus: status, toast: '请先连接 Apple Health' });
      return;
    }

    const end = new Date();
    const start = new Date(end);
    start.setDate(start.getDate() - 14);

    try {
      const samples = await healthKitService.getSleepSamples(start.toISOString(), end.toISOString());
      await healthRepository.saveSleepSamples(samples);
      const now = nowIso();
      const status: HealthSyncStatus = {
        id: 'apple-health',
        permissionState: 'AUTHORIZED',
        lastSyncedAt: now,
        updatedAt: now,
      };
      await healthRepository.saveSyncStatus(status);
      const updatedProfile = { ...profile, lastHealthSyncAt: now, updatedAt: now };
      await profileRepository.save(updatedProfile);
      const healthSleepSamples = await healthRepository.getSleepSamples();
      const nextState = {
        ...get(),
        userProfile: updatedProfile,
        healthSleepSamples,
        healthSyncStatus: status,
      };
      set({
        userProfile: updatedProfile,
        healthSleepSamples,
        healthSyncStatus: status,
        currentRecommendation: recommendationFor(nextState),
        toast: 'Apple Health 睡眠数据已同步',
      });
    } catch (error) {
      const status: HealthSyncStatus = {
        id: 'apple-health',
        permissionState: get().healthSyncStatus?.permissionState ?? 'AUTHORIZED',
        lastSyncedAt: get().healthSyncStatus?.lastSyncedAt,
        lastError: error instanceof Error ? error.message : 'Apple Health 同步失败',
        updatedAt: nowIso(),
      };
      await healthRepository.saveSyncStatus(status);
      set({ healthSyncStatus: status, toast: 'Apple Health 同步失败' });
    }
  },

  async clearAllData() {
    await clearAllLocalData();
    await cancelAllNotifications();
    const persisted = await loadPersistedState();
    set({
      ...persisted,
      currentRecommendation: null,
      toast: '本地数据已清空',
    });
  },

  clearToast() {
    set({ toast: null });
  },
}));
