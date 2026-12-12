import test from 'node:test';
import assert from 'node:assert/strict';
import { run } from './helpers.js';

const out = (source, options) => {
  const result = run(source, options);
  assert.equal(result.error, null, result.error?.message);
  return result.out;
};
const fails = (source, pattern, line) => {
  const { error } = run(source);
  assert.ok(error, 'expected an error');
  assert.match(error.message, pattern);
  if (line) assert.equal(error.line, line);
};

test('design doc shells example', () => {
  assert.deepEqual(out(`let hp = 70
fn heal(x) { return x + 10 }
while hp < 100 {
  hp = heal(hp)
  tuck hp
}
print hp
print peek(hp, 1)
mem[0] = hp
print mem[0]`), ['100', '90', '100']);
});

test('arithmetic, precedence, logic and text', () => {
  assert.deepEqual(out(`print 2 + 3 * 4
print (2 + 3) * 4
print 7 % 3
print -2 + 1
print 0.1 + 0.2
print 1 < 2 and not (2 < 1) || false
let name = "Tia"
print "hi {name}, {1 + 1} \\{x}"`), ['14', '20', '1', '-1', '0.3', 'true', 'hi Tia, 2 {x}']);
});

test('control flow, ranges, lists', () => {
  assert.deepEqual(out(`let xs = [1, 2]
xs += [3]
xs[0] = 9
print xs
print len(xs)
let total = 0
for i in 1..10 {
  if i == 3 { continue } else if i > 5 { break }
  total += i
}
print total
for x in xs { print x }`), ['[9, 2, 3]', '3', '12', '9', '2', '3']);
});

test('lists are values', () => {
  assert.deepEqual(out(`let a = [1]
let b = a
b[0] = 2
print a
print b`), ['[1]', '[2]']);
});

test('functions close over scope and recurse', () => {
  assert.deepEqual(out(`fn fact(n) { if n <= 1 { return 1 } return n * fact(n - 1) }
print fact(5)
fn counter() { let n = 0 fn up() { n += 1 return n } return up }
let c = counter()
c()
print c()`), ['120', '2']);
});

test('pop restores the save before', () => {
  assert.deepEqual(out(`let x = 1
tuck x
x = 2
tuck x
x = 3
pop x
print x
print peek(x, 0)`), ['1', '1']);
});

test('shell errors are clear', () => {
  fails('let x = 1\nprint peek(x, 0)', /no shell/i, 2);
  fails('let x = 1\npop x', /no shell/i, 2);
  fails('let x = 1\ntuck x\npop x', /before/i, 3);
});

test('errors carry a line and a plain message', () => {
  fails('let a = 1\nprint b', /b/, 2);
  fails('mem[1024] = 1', /0 to 1023/, 1);
  fails('mem[-1] = 1', /0 to 1023/, 1);
  fails('print 1 +', /expected/i, 1);
  fails('print "abc', /closing quote/i, 1);
  fails('print 1 / 0', /zero/i, 1);
  fails('print [1][5]', /index/i, 1);
  fails('fn f() { f() }\nf()', /too deep/i);
  fails('print math.floor(1.5)', /use math/i, 1);
  fails('use nothing', /no library/i, 1);
});

test('an endless loop yields instead of freezing', () => {
  const { machine } = run('while true { }', { maxSteps: 500 });
  assert.equal(machine.steps, 500);
  assert.equal(machine.status(), 'running');
});
