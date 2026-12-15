import test from 'node:test';
import assert from 'node:assert/strict';
import { DAY, isStale } from './freshness';

test('fresh sync is not stale', () => {
  const now = new Date('2026-12-15T12:00:00Z');
  assert.equal(isStale(new Date(now.getTime() - DAY + 1), now), false);
});

test('sync older than a day is stale', () => {
  const now = new Date('2026-12-15T12:00:00Z');
  assert.equal(isStale(new Date(now.getTime() - DAY), now), true);
});

test('missing sync is stale', () => {
  assert.equal(isStale(null, new Date()), true);
});

test('clock moved backwards is stale', () => {
  const now = new Date('2026-12-15T12:00:00Z');
  assert.equal(isStale(new Date(now.getTime() + 60_000), now), true);
});
