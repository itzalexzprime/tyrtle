import test from 'node:test';
import assert from 'node:assert/strict';
import { run } from './helpers.js';

const out = (source, options) => {
  const result = run(source, options);
  assert.equal(result.error, null, result.error?.message);
  return result.out;
};

test('careful undoes variables, memory and shells but not printed text', () => {
  const result = run(`let hp = 100
let xs = [1]
tuck hp
careful {
  print "trying"
  hp -= 999
  xs[0] = 5
  mem[3] = 7
  tuck hp
  check hp > 0
} else { print "nope, undone" }
print hp
print xs
print mem[3]
print peek(hp, 0)`);
  assert.deepEqual(result.out, ['trying', 'nope, undone', '100', '[1]', '0', '100']);
  assert.match(result.machine.notes.get(10), /rolled back/);
});

test('when fires each time the condition turns true', () => {
  assert.deepEqual(out(`let hp = 30
when hp < 20 { print "heal me" }
hp = 10
hp = 5
hp = 30
hp = 1
print "end"`), ['heal me', 'heal me', 'end']);
});

test('hatch and every run alongside', () => {
  const { machine } = run(`let hp = 0
hatch { every 2s { hp += 1 } }`, { ms: 6500 });
  assert.equal(machine.lookup('hp'), 3);
});

test('fades drops on a timer and stops at zero', () => {
  assert.equal(run('let hp = 3 fades 1 every 1s', { ms: 2100 }).machine.lookup('hp'), 1);
  assert.equal(run('let hp = 3 fades 1 every 1s', { ms: 9000 }).machine.lookup('hp'), 0);
});

test('egg runs only when first used', () => {
  assert.deepEqual(out(`fn make() { print "made" return 4 }
egg e = make()
print "before"
print e
print e`), ['before', 'made', '4', '4']);
});

test('load and store go through in-browser files', () => {
  assert.deepEqual(out(`egg save = load("save.json")
print save
store("other", [1, "a"])
print load("other")`, { files: { 'save.json': '{"hp":3}' } }), ['{"hp":3}', '[1, a]']);
});

test('fuzzy re-rolls on every read', () => {
  const values = out('fuzzy d = 5..10\nfor i in 1..50 { print d }').map(Number);
  assert.ok(values.every((v) => v >= 5 && v <= 10));
  assert.ok(new Set(values).size > 3);
});

test('ride takes one item per frame', () => {
  const source = 'ride wave in [1, 2, 3] { print wave }';
  assert.deepEqual(run(source).out, ['1']);
  assert.deepEqual(run(source, { ms: 500 }).out, ['1', '2', '3']);
});

test('pond drop reaches every listener', () => {
  assert.deepEqual(out(`let hp = 100
on "hit" (n) { hp -= n print hp }
on "hit" (n) { print "ouch {n}" }
pond.drop("hit", 10)`), ['90', 'ouch 10']);
});

test('slow fn respects its cooldown', () => {
  assert.deepEqual(out(`slow fn boss() { print "boss" } cooldown 3s
boss()
boss()
wait 3s
boss()`, { ms: 4000 }), ['boss', 'boss']);
});

test('echo last repeats earlier statements', () => {
  assert.deepEqual(out('print "a"\nprint "b"\nprint "c"\necho last 2'), ['a', 'b', 'c', 'b', 'c']);
  assert.match(run('print 1\necho last 3').error.message, /only 1/);
});

test('why lists the lines that changed a value', () => {
  const [line] = out('let hp = 1\nhp = 2\nhp += 3\nwhy hp');
  assert.match(line, /line 1.*1.*line 2.*2.*line 3.*5/);
});

test('crawl runs slowly', () => {
  const source = 'crawl for i in 1..3 { print i }';
  assert.ok(run(source).out.length < 3);
  assert.deepEqual(run(source, { ms: 4000 }).out, ['1', '2', '3']);
});

test('joke commands call the host', () => {
  const calls = [];
  const host = { openUrl: (url) => calls.push(url), bsod: () => calls.push('bsod') };
  const result = out('turtle\nrickroll\nbsod', { host });
  assert.match(result[0], /_/);
  assert.match(calls[0], /youtube\.com/);
  assert.equal(calls[1], 'bsod');
});
