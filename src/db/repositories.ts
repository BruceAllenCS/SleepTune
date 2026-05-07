import { mockContents } from '../data/mockContents';
import {
  ContentEffectScore,
  ContentItem,
  ContentDelivery,
  ExternalPlatform,
  Feedback,
  SleepGoal,
  SleepSession,
  SoundType,
  UserProfile,
  HealthSleepSample,
  HealthSleepValue,
  HealthSyncStatus,
  HealthPermissionState,
} from '../types';
import { summarizeFeedbackForContent } from '../utils/scoring';
import { getDatabase } from './database';
import { seedContents } from './migrations';

type UserProfileRow = {
  id: string;
  onboarding_completed: number;
  sleep_goal: string;
  usual_bed_time: string;
  usual_wake_time: string;
  preferred_sound_types: string;
  smart_stop_enabled: number;
  default_timer_minutes: number;
  default_fade_out_enabled: number;
  apple_health_enabled: number;
  health_write_relaxation_enabled: number;
  last_health_sync_at?: string;
  created_at: string;
  updated_at: string;
};

type ContentRow = {
  id: string;
  title: string;
  type: SoundType;
  delivery: ContentDelivery;
  tags: string;
  description: string;
  duration_minutes: number;
  recommended_for: string;
  arousal_risk: ContentItem['arousalRisk'];
  audio_uri: string;
  external_url?: string;
  external_platform?: ExternalPlatform;
  is_premium: number;
};

type SessionRow = {
  id: string;
  content_id: string;
  started_at: string;
  ended_at?: string;
  planned_duration_minutes: number;
  actual_duration_seconds: number;
  stop_mode: SleepSession['stopMode'];
  fade_out_enabled: number;
  smart_stop_triggered: number;
  completed: number;
  feedback_id?: string;
  created_at: string;
};

type FeedbackRow = {
  id: string;
  session_id: string;
  sleep_ease: number;
  morning_recovery: number;
  listen_again: number;
  created_at: string;
};

type ScoreRow = {
  content_id: string;
  total_sessions: number;
  average_sleep_ease: number;
  average_morning_recovery: number;
  average_listen_again: number;
  effect_score: number;
  updated_at: string;
};

type HealthSleepSampleRow = {
  id: string;
  source: string;
  start_date: string;
  end_date: string;
  value: HealthSleepValue;
  created_at: string;
};

type HealthSyncStateRow = {
  id: 'apple-health';
  permission_state: HealthPermissionState;
  last_synced_at?: string;
  last_error?: string;
  updated_at: string;
};

const parseJson = <T>(value: string): T => JSON.parse(value) as T;
const bool = (value: number) => value === 1;

function mapProfile(row: UserProfileRow): UserProfile {
  return {
    id: row.id,
    onboardingCompleted: bool(row.onboarding_completed),
    sleepGoal: parseJson<SleepGoal[]>(row.sleep_goal),
    usualBedTime: row.usual_bed_time,
    usualWakeTime: row.usual_wake_time,
    preferredSoundTypes: parseJson<SoundType[]>(row.preferred_sound_types),
    smartStopEnabled: bool(row.smart_stop_enabled),
    defaultTimerMinutes: row.default_timer_minutes,
    defaultFadeOutEnabled: bool(row.default_fade_out_enabled),
    appleHealthEnabled: bool(row.apple_health_enabled),
    healthWriteRelaxationEnabled: bool(row.health_write_relaxation_enabled),
    lastHealthSyncAt: row.last_health_sync_at,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function mapHealthSleepSample(row: HealthSleepSampleRow): HealthSleepSample {
  return {
    id: row.id,
    source: row.source,
    startDate: row.start_date,
    endDate: row.end_date,
    value: row.value,
    createdAt: row.created_at,
  };
}

function mapHealthSyncState(row: HealthSyncStateRow): HealthSyncStatus {
  return {
    id: row.id,
    permissionState: row.permission_state,
    lastSyncedAt: row.last_synced_at,
    lastError: row.last_error,
    updatedAt: row.updated_at,
  };
}

function mapContent(row: ContentRow): ContentItem {
  return {
    id: row.id,
    title: row.title,
    type: row.type,
    delivery: row.delivery ?? 'AUDIO',
    tags: parseJson<string[]>(row.tags),
    description: row.description,
    durationMinutes: row.duration_minutes,
    recommendedFor: parseJson<SleepGoal[]>(row.recommended_for),
    arousalRisk: row.arousal_risk,
    audioUri: row.audio_uri,
    externalUrl: row.external_url ?? undefined,
    externalPlatform: row.external_platform ?? undefined,
    isPremium: bool(row.is_premium),
  };
}

function mapSession(row: SessionRow): SleepSession {
  return {
    id: row.id,
    contentId: row.content_id,
    startedAt: row.started_at,
    endedAt: row.ended_at,
    plannedDurationMinutes: row.planned_duration_minutes,
    actualDurationSeconds: row.actual_duration_seconds,
    stopMode: row.stop_mode,
    fadeOutEnabled: bool(row.fade_out_enabled),
    smartStopTriggered: bool(row.smart_stop_triggered),
    completed: bool(row.completed),
    feedbackId: row.feedback_id,
    createdAt: row.created_at,
  };
}

function mapFeedback(row: FeedbackRow): Feedback {
  return {
    id: row.id,
    sessionId: row.session_id,
    sleepEase: row.sleep_ease,
    morningRecovery: row.morning_recovery,
    listenAgain: row.listen_again,
    createdAt: row.created_at,
  };
}

function mapScore(row: ScoreRow): ContentEffectScore {
  return {
    contentId: row.content_id,
    totalSessions: row.total_sessions,
    averageSleepEase: row.average_sleep_ease,
    averageMorningRecovery: row.average_morning_recovery,
    averageListenAgain: row.average_listen_again,
    effectScore: row.effect_score,
    updatedAt: row.updated_at,
  };
}

export const profileRepository = {
  async get(): Promise<UserProfile | null> {
    const db = await getDatabase();
    const row = await db.getFirstAsync<UserProfileRow>('SELECT * FROM user_profile LIMIT 1');
    return row ? mapProfile(row) : null;
  },

  async save(profile: UserProfile): Promise<void> {
    const db = await getDatabase();
    await db.runAsync(
      `INSERT OR REPLACE INTO user_profile
        (id, onboarding_completed, sleep_goal, usual_bed_time, usual_wake_time, preferred_sound_types,
         smart_stop_enabled, default_timer_minutes, default_fade_out_enabled, apple_health_enabled,
         health_write_relaxation_enabled, last_health_sync_at, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      profile.id,
      profile.onboardingCompleted ? 1 : 0,
      JSON.stringify(profile.sleepGoal),
      profile.usualBedTime,
      profile.usualWakeTime,
      JSON.stringify(profile.preferredSoundTypes),
      profile.smartStopEnabled ? 1 : 0,
      profile.defaultTimerMinutes,
      profile.defaultFadeOutEnabled ? 1 : 0,
      profile.appleHealthEnabled ? 1 : 0,
      profile.healthWriteRelaxationEnabled ? 1 : 0,
      profile.lastHealthSyncAt ?? null,
      profile.createdAt,
      profile.updatedAt,
    );
  },
};

export const healthRepository = {
  async getSleepSamples(startIso?: string, endIso?: string): Promise<HealthSleepSample[]> {
    const db = await getDatabase();
    let rows: HealthSleepSampleRow[];
    if (startIso && endIso) {
      rows = await db.getAllAsync<HealthSleepSampleRow>(
        `SELECT * FROM health_sleep_samples
         WHERE end_date >= ? AND start_date <= ?
         ORDER BY start_date ASC`,
        startIso,
        endIso,
      );
    } else {
      rows = await db.getAllAsync<HealthSleepSampleRow>(
        'SELECT * FROM health_sleep_samples ORDER BY start_date ASC',
      );
    }
    return rows.map(mapHealthSleepSample);
  },

  async saveSleepSamples(samples: HealthSleepSample[]): Promise<void> {
    const db = await getDatabase();
    for (const sample of samples) {
      await db.runAsync(
        `INSERT OR REPLACE INTO health_sleep_samples
          (id, source, start_date, end_date, value, created_at)
         VALUES (?, ?, ?, ?, ?, ?)`,
        sample.id,
        sample.source,
        sample.startDate,
        sample.endDate,
        sample.value,
        sample.createdAt,
      );
    }
  },

  async getSyncStatus(): Promise<HealthSyncStatus | null> {
    const db = await getDatabase();
    const row = await db.getFirstAsync<HealthSyncStateRow>(
      "SELECT * FROM health_sync_state WHERE id = 'apple-health'",
    );
    return row ? mapHealthSyncState(row) : null;
  },

  async saveSyncStatus(status: HealthSyncStatus): Promise<void> {
    const db = await getDatabase();
    await db.runAsync(
      `INSERT OR REPLACE INTO health_sync_state
        (id, permission_state, last_synced_at, last_error, updated_at)
       VALUES (?, ?, ?, ?, ?)`,
      status.id,
      status.permissionState,
      status.lastSyncedAt ?? null,
      status.lastError ?? null,
      status.updatedAt,
    );
  },
};

export const contentRepository = {
  async getAll(): Promise<ContentItem[]> {
    const db = await getDatabase();
    const rows = await db.getAllAsync<ContentRow>('SELECT * FROM content_items ORDER BY title ASC');
    return rows.map(mapContent);
  },

  async getById(id: string): Promise<ContentItem | null> {
    const db = await getDatabase();
    const row = await db.getFirstAsync<ContentRow>('SELECT * FROM content_items WHERE id = ?', id);
    return row ? mapContent(row) : null;
  },
};

export const sessionRepository = {
  async getAll(): Promise<SleepSession[]> {
    const db = await getDatabase();
    const rows = await db.getAllAsync<SessionRow>('SELECT * FROM sleep_sessions ORDER BY started_at DESC');
    return rows.map(mapSession);
  },

  async save(session: SleepSession): Promise<void> {
    const db = await getDatabase();
    await db.runAsync(
      `INSERT OR REPLACE INTO sleep_sessions
        (id, content_id, started_at, ended_at, planned_duration_minutes, actual_duration_seconds,
         stop_mode, fade_out_enabled, smart_stop_triggered, completed, feedback_id, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      session.id,
      session.contentId,
      session.startedAt,
      session.endedAt ?? null,
      session.plannedDurationMinutes,
      session.actualDurationSeconds,
      session.stopMode,
      session.fadeOutEnabled ? 1 : 0,
      session.smartStopTriggered ? 1 : 0,
      session.completed ? 1 : 0,
      session.feedbackId ?? null,
      session.createdAt,
    );
  },
};

export const feedbackRepository = {
  async getAll(): Promise<Feedback[]> {
    const db = await getDatabase();
    const rows = await db.getAllAsync<FeedbackRow>('SELECT * FROM feedback ORDER BY created_at DESC');
    return rows.map(mapFeedback);
  },

  async save(feedback: Feedback): Promise<void> {
    const db = await getDatabase();
    await db.runAsync(
      `INSERT OR REPLACE INTO feedback (id, session_id, sleep_ease, morning_recovery, listen_again, created_at)
       VALUES (?, ?, ?, ?, ?, ?)`,
      feedback.id,
      feedback.sessionId,
      feedback.sleepEase,
      feedback.morningRecovery,
      feedback.listenAgain,
      feedback.createdAt,
    );
    await db.runAsync('UPDATE sleep_sessions SET feedback_id = ? WHERE id = ?', feedback.id, feedback.sessionId);
  },
};

export const scoreRepository = {
  async getAll(): Promise<ContentEffectScore[]> {
    const db = await getDatabase();
    const rows = await db.getAllAsync<ScoreRow>('SELECT * FROM content_effect_scores ORDER BY effect_score DESC');
    return rows.map(mapScore);
  },

  async save(score: ContentEffectScore): Promise<void> {
    const db = await getDatabase();
    await db.runAsync(
      `INSERT OR REPLACE INTO content_effect_scores
        (content_id, total_sessions, average_sleep_ease, average_morning_recovery,
         average_listen_again, effect_score, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      score.contentId,
      score.totalSessions,
      score.averageSleepEase,
      score.averageMorningRecovery,
      score.averageListenAgain,
      score.effectScore,
      score.updatedAt,
    );
  },

  async recomputeForContent(contentId: string): Promise<ContentEffectScore | null> {
    const db = await getDatabase();
    const rows = await db.getAllAsync<FeedbackRow>(
      `SELECT feedback.* FROM feedback
       INNER JOIN sleep_sessions ON sleep_sessions.id = feedback.session_id
       WHERE sleep_sessions.content_id = ?`,
      contentId,
    );
    if (!rows.length) return null;
    const score = summarizeFeedbackForContent(contentId, rows.map(mapFeedback));
    await this.save(score);
    return score;
  },
};

export async function clearAllLocalData(): Promise<void> {
  const db = await getDatabase();
  await db.execAsync(`
    DELETE FROM feedback;
    DELETE FROM sleep_sessions;
    DELETE FROM content_effect_scores;
    DELETE FROM health_sleep_samples;
    DELETE FROM health_sync_state;
    DELETE FROM user_profile;
    DELETE FROM content_items;
  `);
  await seedContents(mockContents);
}
