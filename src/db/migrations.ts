import { mockContents } from '../data/mockContents';
import { ContentItem } from '../types';
import { getDatabase } from './database';

const serialize = <T>(value: T) => JSON.stringify(value);

export async function runMigrations(): Promise<void> {
  const db = await getDatabase();
  await db.execAsync(`
    PRAGMA journal_mode = WAL;

    CREATE TABLE IF NOT EXISTS user_profile (
      id TEXT PRIMARY KEY NOT NULL,
      onboarding_completed INTEGER NOT NULL,
      sleep_goal TEXT NOT NULL,
      usual_bed_time TEXT NOT NULL,
      usual_wake_time TEXT NOT NULL,
      preferred_sound_types TEXT NOT NULL,
      smart_stop_enabled INTEGER NOT NULL,
      default_timer_minutes INTEGER NOT NULL,
      default_fade_out_enabled INTEGER NOT NULL,
      apple_health_enabled INTEGER NOT NULL DEFAULT 0,
      health_write_relaxation_enabled INTEGER NOT NULL DEFAULT 0,
      last_health_sync_at TEXT,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS content_items (
      id TEXT PRIMARY KEY NOT NULL,
      title TEXT NOT NULL,
      type TEXT NOT NULL,
      delivery TEXT NOT NULL DEFAULT 'AUDIO',
      tags TEXT NOT NULL,
      description TEXT NOT NULL,
      duration_minutes INTEGER NOT NULL,
      recommended_for TEXT NOT NULL,
      arousal_risk TEXT NOT NULL,
      audio_uri TEXT NOT NULL,
      external_url TEXT,
      external_platform TEXT,
      is_premium INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS sleep_sessions (
      id TEXT PRIMARY KEY NOT NULL,
      content_id TEXT NOT NULL,
      started_at TEXT NOT NULL,
      ended_at TEXT,
      planned_duration_minutes INTEGER NOT NULL,
      actual_duration_seconds INTEGER NOT NULL,
      stop_mode TEXT NOT NULL,
      fade_out_enabled INTEGER NOT NULL,
      smart_stop_triggered INTEGER NOT NULL,
      completed INTEGER NOT NULL,
      feedback_id TEXT,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS feedback (
      id TEXT PRIMARY KEY NOT NULL,
      session_id TEXT NOT NULL,
      sleep_ease INTEGER NOT NULL,
      morning_recovery INTEGER NOT NULL,
      listen_again INTEGER NOT NULL,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS content_effect_scores (
      content_id TEXT PRIMARY KEY NOT NULL,
      total_sessions INTEGER NOT NULL,
      average_sleep_ease REAL NOT NULL,
      average_morning_recovery REAL NOT NULL,
      average_listen_again REAL NOT NULL,
      effect_score REAL NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS health_sleep_samples (
      id TEXT PRIMARY KEY NOT NULL,
      source TEXT NOT NULL,
      start_date TEXT NOT NULL,
      end_date TEXT NOT NULL,
      value TEXT NOT NULL,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS health_sync_state (
      id TEXT PRIMARY KEY NOT NULL,
      permission_state TEXT NOT NULL,
      last_synced_at TEXT,
      last_error TEXT,
      updated_at TEXT NOT NULL
    );
  `);

  await ensureColumn('user_profile', 'apple_health_enabled', 'INTEGER NOT NULL DEFAULT 0');
  await ensureColumn('user_profile', 'health_write_relaxation_enabled', 'INTEGER NOT NULL DEFAULT 0');
  await ensureColumn('user_profile', 'last_health_sync_at', 'TEXT');
  await ensureColumn('content_items', 'delivery', "TEXT NOT NULL DEFAULT 'AUDIO'");
  await ensureColumn('content_items', 'external_url', 'TEXT');
  await ensureColumn('content_items', 'external_platform', 'TEXT');

  const existing = await db.getFirstAsync<{ count: number }>('SELECT COUNT(*) AS count FROM content_items');
  if (!existing?.count) {
    await seedContents(mockContents);
  } else {
    await seedContents(mockContents);
  }
}

async function ensureColumn(tableName: string, columnName: string, definition: string): Promise<void> {
  const db = await getDatabase();
  const columns = await db.getAllAsync<{ name: string }>(`PRAGMA table_info(${tableName})`);
  if (!columns.some((column) => column.name === columnName)) {
    await db.execAsync(`ALTER TABLE ${tableName} ADD COLUMN ${columnName} ${definition}`);
  }
}

export async function seedContents(contents: ContentItem[]): Promise<void> {
  const db = await getDatabase();
  for (const item of contents) {
    await db.runAsync(
      `INSERT OR REPLACE INTO content_items
        (id, title, type, delivery, tags, description, duration_minutes, recommended_for,
         arousal_risk, audio_uri, external_url, external_platform, is_premium)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      item.id,
      item.title,
      item.type,
      item.delivery,
      serialize(item.tags),
      item.description,
      item.durationMinutes,
      serialize(item.recommendedFor),
      item.arousalRisk,
      item.audioUri,
      item.externalUrl ?? null,
      item.externalPlatform ?? null,
      item.isPremium ? 1 : 0,
    );
  }
}
