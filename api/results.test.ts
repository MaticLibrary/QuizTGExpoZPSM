import test from 'node:test';
import assert from 'node:assert/strict';
import { mergeResults, type Result } from '../data/results';

test('local and server results are merged and sorted', () => {
  const local: Result[] = [{
    id: 'local-1',
    nick: 'Ania',
    score: 8,
    total: 10,
    type: 'Historia',
    date: '2026-12-15',
  }];
  const server: Result[] = [{
    id: 'server-1',
    nick: 'Piotr',
    score: 7,
    total: 10,
    type: 'Geografia',
    date: '2026-12-14',
  }];

  const merged = mergeResults(local, server);
  assert.deepEqual(merged.map((item) => item.nick), ['Ania', 'Piotr']);
});

test('the same result is not duplicated', () => {
  const result: Result = {
    id: 'local-1',
    nick: 'Ania',
    score: 8,
    total: 10,
    type: 'Historia',
    date: '2026-12-15',
  };
  const serverCopy = { ...result, id: 'server-1' };

  assert.equal(mergeResults([result], [serverCopy]).length, 1);
});

test('new local result is sorted before older results', () => {
  const older: Result = {
    id: 'server-old',
    nick: 'Stary',
    score: 5,
    total: 10,
    type: 'Test',
    date: '2025-12-01',
  };
  const newest: Result = {
    id: 'local-new',
    nick: 'Nowy',
    score: 7,
    total: 10,
    type: 'Test',
    date: '2026-12-15',
  };

  assert.equal(mergeResults([newest], [older])[0].nick, 'Nowy');
});
