import * as SQLite from 'expo-sqlite';

export type SleepTuneDatabase = SQLite.SQLiteDatabase;

let database: SleepTuneDatabase | null = null;

export async function getDatabase(): Promise<SleepTuneDatabase> {
  if (!database) {
    database = await SQLite.openDatabaseAsync('sleeptune.db');
  }
  return database;
}

export function resetDatabaseHandle(): void {
  database = null;
}
