import test from 'node:test';
import assert from 'node:assert/strict';
import { run } from './helpers.js';

const out = (source) => {
  const result = run(source);
  assert.equal(result.error, null, result.error?.message);
  return result.out;
};

test('math, text and list', () => {
  assert.deepEqual(out(`use math
use text
use list
print math.floor(2.7)
print math.max(1, 9, 3)
print text.upper("ab")
print text.split("a,b", ",")
print text.number("4") + 1
let xs = list.push([3, 1], 2)
print list.sort(xs)
fn double(x) { return x * 2 }
print list.map(xs, double)
fn big(x) { return x > 1 }
print list.filter(xs, big)
print list.join(xs, "-")`), ['2', '9', 'AB', '[a, b]', '5', '[1, 2, 3]', '[6, 2, 4]', '[3, 2]', '3-1-2']);
});

test('random, time, color, storage', () => {
  assert.deepEqual(out(`use random
use time
use color
use storage
let r = random.int(3, 3)
print r
print random.pick([8])
print time.seconds()
print color.rgb(255, 0, 16)
store("k", 1)
print storage.has("k")
storage.remove("k")
print storage.has("k")`), ['3', '8', '0', '#ff0010', 'true', 'false']);
});

test('draw, gui, sound and later libraries', () => {
  const sounds = [];
  const { machine, error, out: printed } = run(`use draw
use gui
use sound
use game
use physics
use vector
use json
use chart
use particles
draw.forward(50)
draw.right(90)
draw.forward(50)
gui.box(0, 0, 10, 10, "red")
gui.circle(5, 5, 3, "blue")
sound.beep(440, 100)
let a = game.sprite(0, 0, 10, 10, "green")
let b = game.sprite(20, 0, 10, 10, "red")
print game.touching(a, b)
game.move(b, -15, 0)
print game.touching(a, b)
print physics.step([0, 0], [1, 0], [0, 10], 1)
print vector.add([1, 2], [3, 4])
print vector.length([3, 4])
print json.read(json.write([1, "x", true]))
chart.bar([1, 2, 3])
particles.burst(10, 10, "orange", 5)
particles.step()
print particles.count()`, { host: { sound: (s) => sounds.push(s) } });
  assert.equal(error, null, error?.message);
  assert.deepEqual(printed, ['false', 'true', '[[1, 10], [1, 10]]', '[4, 6]', '5', '[1, x, true]', '5']);
  assert.ok(machine.shapes.length >= 7);
  assert.equal(sounds.length, 1);
});
