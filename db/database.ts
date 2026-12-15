import * as SQLite from 'expo-sqlite';
import { Platform } from 'react-native';
import type { Task } from '../data/tasks';
import type { TestSummary } from '../data/tests';

type TestRow = {
  id: string;
  name: string;
  description: string;
  numberOfTasks: number;
};

type TaskRow = {
  testId: string;
  payload: string;
};

type MetaRow = {
  key: string;
  value: string;
};

let databasePromise: Promise<SQLite.SQLiteDatabase> | null = null;

export async function getDatabase(): Promise<SQLite.SQLiteDatabase> {
  if (Platform.OS === 'web') {
    throw new Error('SQLite is unavailable on the Expo web preview; using network data.');
  }
  if (!databasePromise) {
    databasePromise = (async () => {
      const database = await SQLite.openDatabaseAsync('quiz.db');
      await database.execAsync(`
        CREATE TABLE IF NOT EXISTS tests (
          id TEXT PRIMARY KEY NOT NULL,
          name TEXT NOT NULL,
          description TEXT NOT NULL,
          numberOfTasks INTEGER NOT NULL
        );
        CREATE TABLE IF NOT EXISTS tasks (
          testId TEXT PRIMARY KEY NOT NULL,
          payload TEXT NOT NULL
        );
        CREATE TABLE IF NOT EXISTS meta (
          key TEXT PRIMARY KEY NOT NULL,
          value TEXT NOT NULL
        );
      `);
      return database;
    })();
  }
  return databasePromise;
}

export async function saveTests(tests: TestSummary[]): Promise<void> {
  const database = await getDatabase();
  await database.withTransactionAsync(async () => {
    await database.runAsync('DELETE FROM tests');
    for (const test of tests) {
      await database.runAsync(
        'INSERT INTO tests (id, name, description, numberOfTasks) VALUES (?, ?, ?, ?)',
        test.id,
        test.name,
        test.description,
        test.numberOfTasks,
      );
    }
  });
}

export async function loadTests(): Promise<TestSummary[]> {
  const database = await getDatabase();
  const rows = await database.getAllAsync<TestRow>(
    'SELECT id, name, description, numberOfTasks FROM tests',
  );
  return rows.map((row) => ({
    id: row.id,
    name: row.name,
    description: row.description,
    numberOfTasks: row.numberOfTasks,
  }));
}

export async function saveTasks(testId: string, tasks: Task[]): Promise<void> {
  const database = await getDatabase();
  await database.runAsync(
    'INSERT OR REPLACE INTO tasks (testId, payload) VALUES (?, ?)',
    testId,
    JSON.stringify(tasks),
  );
}

export async function loadTasks(testId: string): Promise<Task[] | null> {
  const database = await getDatabase();
  const row = await database.getFirstAsync<TaskRow>(
    'SELECT testId, payload FROM tasks WHERE testId = ?',
    testId,
  );
  if (!row) return null;
  try {
    return JSON.parse(row.payload) as Task[];
  } catch {
    await database.runAsync('DELETE FROM tasks WHERE testId = ?', testId);
    return null;
  }
}

export async function readMeta(key: string): Promise<string | null> {
  const database = await getDatabase();
  const row = await database.getFirstAsync<MetaRow>(
    'SELECT key, value FROM meta WHERE key = ?',
    key,
  );
  return row?.value ?? null;
}

export async function writeMeta(key: string, value: string): Promise<void> {
  const database = await getDatabase();
  await database.runAsync(
    'INSERT OR REPLACE INTO meta (key, value) VALUES (?, ?)',
    key,
    value,
  );
}
