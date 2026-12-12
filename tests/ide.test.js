import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { writeFileSync, mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { run } from './helpers.js';
import { EXAMPLES } from '../src/ide/examples.js';
import { encodeProgram, decodeProgram } from '../src/ide/share.js';
import { suggest } from '../src/ide/complete.js';
import { padKeys } from '../src/ide/pad.js';

for (const [name, source] of Object.entries(EXAMPLES)) {
  test(`example runs cleanly: ${name}`, () => {
    const { error } = run(source, { ms: 8000 });
    assert.equal(error, null, `${error?.message} (line ${error?.line})`);
  });
}

test('rewind can go back and forward again', () => {
  const { session } = run('let a = 1\na = 2\na = 3');
  const end = session.machine.steps;
  session.rewindTo(2);
  assert.equal(session.machine.lookup('a'), 1);
  assert.equal(session.head, end);
  session.rewindTo(end);
  assert.equal(session.machine.lookup('a'), 3);
});

test('shared programs survive a round trip', async () => {
  const source = 'print "привет 🐢"\n'.repeat(20);
  const encoded = await encodeProgram(source);
  assert.match(encoded, /^[A-Za-z0-9_-]+$/);
  assert.equal(await decodeProgram(encoded), source);
  await assert.rejects(decodeProgram(await encodeProgram('a'.repeat(200000))), /too big/);
});

test('autocomplete offers keywords, names and library members', () => {
  assert.ok(suggest('wh', 2).items.includes('while'));
  assert.deepEqual(suggest('let health = 1\nheal', 19).items, ['health']);
  assert.ok(suggest('math.fl', 7).items.includes('floor'));
  assert.deepEqual(suggest('a', 1).items, []);
});

test('the command line runs a program', () => {
  const file = join(mkdtempSync(join(tmpdir(), 'tyr-')), 'a.tyr');
  writeFileSync(file, 'for i in 1..3 { print i }\nstore("k", 1)');
  const cli = fileURLToPath(new URL('../bin/tyrtle.js', import.meta.url));
  assert.equal(execFileSync(process.execPath, [cli, file], { encoding: 'utf8' }), '1\n2\n3\n');
});

test('phone buttons match the keys a program listens to', () => {
  assert.deepEqual(padKeys(['hit', 'key:right', 'key:left']), ['left', 'right']);
  assert.deepEqual(padKeys(['key:space', 'key:a']), ['space', 'a']);
  assert.deepEqual(padKeys(['key']), ['left', 'up', 'down', 'right', 'space']);
  assert.deepEqual(padKeys([]), []);
});
