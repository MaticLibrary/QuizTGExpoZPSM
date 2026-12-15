import type { Result } from '../data/results';
import type { TestSummary } from '../data/tests';
import type { Task } from '../data/tasks';

export class ShapeError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'ShapeError';
  }
}

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function stringField(raw: Record<string, unknown>, ...names: string[]): string | null {
  for (const name of names) {
    const value = raw[name];
    if (typeof value === 'string') return value;
  }
  return null;
}

function numberField(raw: Record<string, unknown>, fallback: number, ...names: string[]): number {
  for (const name of names) {
    const value = raw[name];
    if (typeof value === 'number' && Number.isFinite(value)) return value;
  }
  return fallback;
}

export function toTestSummary(raw: unknown): TestSummary {
  if (!isObject(raw)) throw new ShapeError('A test has to be an object');
  const id = stringField(raw, 'id', '_id');
  const name = stringField(raw, 'name', 'title');
  if (!id || !name) throw new ShapeError('A test needs id and name');

  return {
    id,
    name,
    description: typeof raw.description === 'string' ? raw.description : '',
    numberOfTasks: numberField(raw, 0, 'numberOfTasks', 'nrOfTasks', 'total'),
  };
}

export function toTestList(raw: unknown): TestSummary[] {
  if (!Array.isArray(raw)) throw new ShapeError('The test response has to be a list');
  const translated: TestSummary[] = [];
  for (const item of raw) {
    try {
      translated.push(toTestSummary(item));
    } catch (error) {
      if (error instanceof ShapeError) continue;
      throw error;
    }
  }
  return translated;
}

export function toTask(raw: unknown): Task {
  if (!isObject(raw) || typeof raw.question !== 'string' || !Array.isArray(raw.answers)) {
    throw new ShapeError('A task has to contain a question and answers');
  }

  const answers = raw.answers.flatMap((answer) => {
    if (!isObject(answer) || typeof answer.content !== 'string' || typeof answer.isCorrect !== 'boolean') {
      return [];
    }
    return [{ content: answer.content, isCorrect: answer.isCorrect }];
  });

  if (answers.length === 0) throw new ShapeError('A task needs at least one answer');
  const duration = typeof raw.duration === 'number' && Number.isFinite(raw.duration)
    ? raw.duration
    : 20;

  return { question: raw.question, answers, duration };
}

export function toTaskList(raw: unknown): Task[] {
  if (!isObject(raw) || !Array.isArray(raw.tasks)) {
    throw new ShapeError('The test response has to contain a tasks list');
  }
  const translated: Task[] = [];
  for (const item of raw.tasks) {
    try {
      translated.push(toTask(item));
    } catch (error) {
      if (error instanceof ShapeError) continue;
      throw error;
    }
  }
  return translated;
}

export function toResult(raw: unknown): Result {
  if (!isObject(raw)) throw new ShapeError('A result has to be an object');
  const id = stringField(raw, 'id', '_id');
  const nick = stringField(raw, 'nick', 'name');
  const type = typeof raw.type === 'string' ? raw.type : '';
  const score = numberField(raw, 0, 'score');
  const total = numberField(raw, 0, 'total');
  if (!id || !nick) throw new ShapeError('A result needs id and nick');

  const createdOn = typeof raw.createdOn === 'string'
    ? raw.createdOn
    : typeof raw.date === 'string'
      ? raw.date
      : '';

  const rawDate = createdOn.split(' ')[0] || createdOn.slice(0, 10);
  let date = rawDate;
  const isoLike = /^(\d{4})-(\d{2})-(\d{2})$/.exec(rawDate);
  if (isoLike) {
    const [, year, middle, end] = isoLike;
    const middleNumber = Number(middle);
    const endNumber = Number(end);
    if (middleNumber > 12 && endNumber <= 12) {
      date = `${year}-${end.padStart(2, '0')}-${middle.padStart(2, '0')}`;
    }
  }

  return {
    id,
    nick,
    score,
    total,
    type,
    date,
  };
}

export function toResultList(raw: unknown): Result[] {
  if (!Array.isArray(raw)) throw new ShapeError('The result response has to be a list');
  const translated: Result[] = [];
  for (const item of raw) {
    try {
      translated.push(toResult(item));
    } catch (error) {
      if (error instanceof ShapeError) continue;
      throw error;
    }
  }
  return translated;
}
