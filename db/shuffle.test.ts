import test from 'node:test';
import assert from 'node:assert/strict';
import { pickOne, shuffle } from './shuffle';

test('shuffle preserves elements and does not mutate the original', () => {
  const original = [1, 2, 3, 4];
  const shuffled = shuffle(original);
  assert.deepEqual([...shuffled].sort((a, b) => a - b), original);
  assert.deepEqual(original, [1, 2, 3, 4]);
});

test('shuffle changes the order for a sufficiently large input', () => {
  const original = Array.from({ length: 20 }, (_, index) => index);
  const results = new Set(Array.from({ length: 200 }, () => shuffle(original).join(',')));
  assert.ok(results.size > 1);
});

test('pickOne returns an element or undefined for an empty list', () => {
  assert.equal(pickOne([]), undefined);
  assert.ok([1, 2, 3].includes(pickOne([1, 2, 3]) as number));
});
