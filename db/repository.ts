import { fetchTasks, fetchTests } from '../api/remote';
import type { Task } from '../data/tasks';
import type { TestSummary } from '../data/tests';
import { isOfflineForced } from '../api/offline';
import { loadTasks, loadTests, readMeta, saveTasks, saveTests, writeMeta } from './database';
import { isStale } from './freshness';
import { getJSON, setJSON } from '../storage/storage';

export const LAST_SYNC = 'tests.lastSync';

export type TestLoadResult = {
  tests: TestSummary[];
  source: 'cache' | 'fresh';
  syncedAt: string | null;
};

export type TaskLoadResult = {
  tasks: Task[];
  source: 'cache' | 'fresh';
};

export class NoCachedDataError extends Error {
  constructor(message = 'Brak danych w pamięci urządzenia i brakuje połączenia.') {
    super(message);
    this.name = 'NoCachedDataError';
  }
}

const TEST_CACHE_KEY = 'quiz.tests.cache';
const TEST_SYNC_KEY = 'quiz.tests.sync';
const TASK_CACHE_PREFIX = 'quiz.tasks.cache.';

async function loadWebTests(): Promise<TestSummary[]> {
  return (await getJSON<TestSummary[]>(TEST_CACHE_KEY)) ?? [];
}

async function saveWebTests(tests: TestSummary[]): Promise<void> {
  await setJSON(TEST_CACHE_KEY, tests);
}

async function loadWebSync(): Promise<string | null> {
  const raw = await getJSON<string>(TEST_SYNC_KEY);
  return raw;
}

function parseLastSync(raw: string | null): Date | null {
  if (!raw) return null;
  const value = new Date(raw);
  return Number.isNaN(value.getTime()) ? null : value;
}

export async function getTests(force = false): Promise<TestLoadResult> {
  let stored: TestSummary[] = [];
  let syncedAt: string | null = null;
  try {
    stored = await loadTests();
  } catch (caught) {
    console.warn('SQLite cache unavailable:', caught);
    stored = await loadWebTests();
  }
  try {
    syncedAt = await readMeta(LAST_SYNC);
  } catch (caught) {
    console.warn('SQLite metadata unavailable:', caught);
    syncedAt = await loadWebSync();
  }
  const lastSync = parseLastSync(syncedAt);

  if (!force && !isOfflineForced() && !isStale(lastSync, new Date()) && stored.length > 0) {
    return { tests: stored, source: 'cache', syncedAt };
  }

  if (isOfflineForced()) {
    if (stored.length > 0) return { tests: stored, source: 'cache', syncedAt };
    throw new NoCachedDataError();
  }

  try {
    const tests = await fetchTests();
    try {
      await saveTests(tests);
      await writeMeta(LAST_SYNC, new Date().toISOString());
    } catch (caught) {
      console.warn('SQLite write unavailable:', caught);
    }
    await saveWebTests(tests);
    await setJSON(TEST_SYNC_KEY, new Date().toISOString());
    syncedAt = await loadWebSync();
    return { tests, source: 'fresh', syncedAt: new Date().toISOString() };
  } catch (caught) {
    if (stored.length > 0) return { tests: stored, source: 'cache', syncedAt };
    throw caught instanceof Error ? caught : new Error(String(caught));
  }
}

export async function getTasks(testId: string, force = false): Promise<TaskLoadResult> {
  let stored: Task[] | null = null;
  try {
    stored = await loadTasks(testId);
  } catch (caught) {
    console.warn('SQLite task cache unavailable:', caught);
  }
  if (!stored) {
    stored = await getJSON<Task[]>(TASK_CACHE_PREFIX + testId);
  }
  if (isOfflineForced() && !force) {
    if (stored) return { tasks: stored, source: 'cache' };
    throw new NoCachedDataError('Ten test nie został pobrany na urządzenie.');
  }

  try {
    const tasks = await fetchTasks(testId);
    try {
      await saveTasks(testId, tasks);
    } catch (caught) {
      console.warn('SQLite task write unavailable:', caught);
    }
    await setJSON(TASK_CACHE_PREFIX + testId, tasks);
    return { tasks, source: 'fresh' };
  } catch (caught) {
    if (stored) return { tasks: stored, source: 'cache' };
    throw caught instanceof Error ? caught : new Error(String(caught));
  }
}
