import { request } from './client';
import { toResultList, toTaskList, toTestList } from './adapters';
import { RESULTS_URL, resultUrl, TESTS_URL, testUrl } from './config';
import type { Result } from '../data/results';
import type { Task } from '../data/tasks';
import type { TestSummary } from '../data/tests';

export async function fetchTests(): Promise<TestSummary[]> {
  const response = await request(TESTS_URL);
  const raw: unknown = await response.json();
  return toTestList(raw);
}

export async function fetchTasks(testId: string): Promise<Task[]> {
  const response = await request(testUrl(testId));
  const raw: unknown = await response.json();
  return toTaskList(raw);
}

export async function fetchResults(): Promise<Result[]> {
  const response = await request(RESULTS_URL);
  const raw: unknown = await response.json();
  return toResultList(raw);
}

export async function sendResult(payload: {
  nick: string;
  score: number;
  total: number;
  type: string;
}): Promise<unknown> {
  const response = await request(resultUrl, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  await response.text();
  return undefined;
}
