import test from 'node:test';
import assert from 'node:assert/strict';
import { LESSONS, grade } from '../src/ide/lessons.js';

for (const [i, lesson] of LESSONS.entries()) {
  test(`lesson ${i + 1} (${lesson.title}): the answer passes and the starter does not`, () => {
    assert.deepEqual(grade(lesson, lesson.solution), { ok: true, message: 'You did it.' });
    assert.equal(grade(lesson, lesson.code).ok, false);
  });
}

test('a broken program is reported with its line', () => {
  assert.match(grade(LESSONS[0], 'print "a"\nprint (').message, /^Line 2/);
});
