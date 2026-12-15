import test from 'node:test';
import assert from 'node:assert/strict';
import {
  ShapeError,
  toResult,
  toResultList,
  toTask,
  toTaskList,
  toTestList,
  toTestSummary,
} from './adapters';

test('_id is accepted where id is expected', () => {
  assert.equal(toTestSummary({ _id: 'xyz', name: 'Test' }).id, 'xyz');
});

test('one broken test entry does not take down the list', () => {
  const list = toTestList([
    { id: 'a', name: 'First' },
    { id: 'b' },
    { id: 'c', name: 'Third' },
  ]);
  assert.equal(list.length, 2);
});

test('a non-list test response throws ShapeError', () => {
  assert.throws(() => toTestList({ tests: [] }), ShapeError);
});

test('isCorrect has to be a boolean', () => {
  assert.throws(
    () => toTask({
      question: 'Question',
      answers: [{ content: 'Yes', isCorrect: 'yes' }],
    }),
    ShapeError
  );
});

test('broken task entries are skipped', () => {
  const list = toTaskList({
    tasks: [
      { question: 'Good', answers: [{ content: 'A', isCorrect: true }], duration: 20 },
      { question: 'Missing answers' },
    ],
  });
  assert.equal(list.length, 1);
});

test('result timestamp is cut down and normalized to a date', () => {
  const result = toResult({
    id: 'r1',
    nick: 'Test',
    score: 3,
    total: 5,
    type: 'History',
    createdOn: '2026-27-11 22:39:07',
  });
  assert.equal(result.date, '2026-11-27');
  assert.equal(result.id, 'r1');
});

test('server DD-MM date is normalized to ISO MM-DD', () => {
  const result = toResult({
    id: 'r2',
    nick: 'Test',
    score: 4,
    total: 10,
    type: 'Zagadki',
    createdOn: '2026-15-12',
  });
  assert.equal(result.date, '2026-12-15');
});

test('one broken result entry is skipped', () => {
  const list = toResultList([
    { id: 'ok', nick: 'A', score: 1, total: 2, type: 'Test', createdOn: '2026-01-01' },
    { score: 1, total: 2 },
  ]);
  assert.equal(list.length, 1);
});

test('real task response is translated', () => {
  const list = toTaskList({
    id: '62032610069ef9b2616c761c',
    tasks: [
      {
        question: 'Układ ze wspólnym emiterem oznaczamy:',
        answers: [
          { content: 'OE', isCorrect: true },
          { content: 'OB', isCorrect: false },
        ],
        duration: 30,
      },
    ],
  });

  assert.equal(list.length, 1);
  assert.equal(list[0].question, 'Układ ze wspólnym emiterem oznaczamy:');
  assert.equal(list[0].answers[0].isCorrect, true);
});
