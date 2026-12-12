// One test per defect found in code review: freezes, rollback leaks and replay drift.
import test from 'node:test';
import assert from 'node:assert/strict';
import { run } from './helpers.js';

const quick = (label, work, ms = 3000) => {
  const start = Date.now();
  const result = work();
  assert.ok(Date.now() - start < ms, `${label} took ${Date.now() - start}ms`);
  return result;
};

test('timers are capped', () => {
  const { error } = quick('timers', () => run('while true { let x = 1 fades 1 every 10ms }'));
  assert.match(error.message, /too many timers/i);
});

test('watchers are capped', () => {
  assert.match(run('while true { when false { } }').error.message, /too many/i);
});

test('lists that multiply themselves are refused', () => {
  assert.match(quick('doubling', () => run('let a = [0]\nfor i in 1..40 { a = [a, a] }')).error.message, /too big/i);
  assert.match(quick('nesting', () => run('let a = [0]\nwhile true { a = [a] }')).error.message, /too big|too deep/i);
});

test('a careful block cannot use unlimited memory, and large ones nest', () => {
  const runaway = quick('journal', () => run('let x = 0\ncareful { while true { x += 1 } } else { print "stopped" }', { maxSteps: 2000000 }), 20000);
  assert.deepEqual(runaway.out, ['stopped']);
  assert.equal(runaway.machine.lookup('x'), 0);
  const nested = run('let x = 0\ncareful { careful { for i in 1..150000 { x = i } } }\nprint x', { maxSteps: 2000000 });
  assert.equal(nested.error, null, nested.error?.message);
});

test('careful only undoes its own changes, and when never sees undone state', () => {
  const faded = run(`let hp = 100 fades 10 every 100ms
let n = 0
careful { for i in 1..300 { n += 1 }
  check false }`, { maxSteps: 100, ms: 2000 });
  assert.ok(faded.machine.lookup('hp') < 100);
  const { out } = run(`let hp = 100
when hp < 20 { print "heal me!" }
careful { hp = 10
  for i in 1..20 { }
  check false }`);
  assert.deepEqual(out, []);
});

test('careful also takes back watchers, turtles, timers, handlers and cooldowns', () => {
  const { out, machine } = run(`let x = 0
slow fn hi() { print "hi" } cooldown 9s
careful {
  when x > 0 { print "watcher" }
  hatch { print "baby" }
  every 1s { print "tick" }
  on "go" { print "handler" }
  hi()
  check false
}
x = 1
pond.drop("go")
hi()`, { ms: 2000 });
  assert.deepEqual(out, ['hi', 'hi']);
  assert.equal(machine.timers.length, 0);
});

test('break and continue need a loop', () => {
  assert.match(run('if true { break }').error.message, /inside a loop/i);
  assert.match(run('for i in 1..2 { fn f() { continue } }').error.message, /inside a loop/i);
});

test('labels and conditions cannot change the program', () => {
  const { machine } = run(`let n = 0
fn bump() { n += 1 return n }
window "w" { label "{bump()}" }`);
  assert.match(machine.textOf(machine.windows[0].widgets[0]), /can't change/);
  assert.equal(machine.lookup('n'), 0);
  const local = run(`fn sum() { let t = 0 for i in 1..3 { t += i } return t }
window "w" { label "{sum()}" }`);
  assert.equal(local.machine.textOf(local.machine.windows[0].widgets[0]), '6');
});

test('a slow condition is cut off', () => {
  const { error } = quick('condition', () => run(`fn heavy() { let i = 0 while i < 30000 { i += 1 } return 0 }
when heavy() > 0 { }`));
  assert.match(error.message, /too long/);
});

test('a condition about time fires', () => {
  assert.deepEqual(run('use time\nwhen time.seconds() > 0.5 { print "late" }', { ms: 2000 }).out, ['late']);
});

test('two turtles can wait for the same egg', () => {
  const result = run('fn f() { wait 100ms return 1 }\negg e = f()\nhatch { print e }\nprint e', { ms: 1000 });
  assert.equal(result.error, null, result.error?.message);
  assert.deepEqual(result.out, ['1', '1']);
});

test('typing replaces an egg value', () => {
  const { session, machine } = run('egg name = "Bob"\nwindow "w" { input name }');
  session.act({ kind: 'input', id: machine.windows[0].widgets[0].id, value: 'Ann' });
  assert.equal(machine.lookup('name'), 'Ann');
});

test('huge text is refused before it is built', () => {
  const source = `use list
use text
let s = "x"
for i in 1..12 { s = s + s }
careful { let t = list.join(list.range(1, 99999), s) } else { print "no join" }
careful { let u = text.replace(s, "x", s) } else { print "no replace" }`;
  assert.deepEqual(quick('join', () => run(source)).out, ['no join', 'no replace']);
});

test('stored data has a limit', () => {
  const { error } = run('let s = "x"\nfor i in 1..16 { s = s + s }\nfor i in 1..200 { store("k{i}", s) }');
  assert.match(error.message, /storage is full/i);
});
