import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { run } from './helpers.js';

const skill = readFileSync(new URL('../skill/tyrtlelang/SKILL.md', import.meta.url), 'utf8');
const blocks = [...skill.matchAll(/```tyr\r?\n([\s\S]*?)```/g)].map((match) => match[1]);

test('the skill has code to check', () => assert.ok(blocks.length >= 4));

blocks.forEach((source, i) => {
  test(`skill code block ${i + 1} runs`, () => {
    const { error } = run(source, { ms: 4000 });
    assert.equal(error, null, `${error?.message} (line ${error?.line})`);
  });
});
