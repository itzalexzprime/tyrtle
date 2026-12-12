import test from 'node:test';
import assert from 'node:assert/strict';
import { run } from './helpers.js';

test('rewind replays to an earlier step, with the same random numbers', () => {
  const { session } = run('use random\nlet a = random.int(1, 1000000)\nlet b = 1\nb = 2\nprint a');
  const end = session.machine.steps;
  const a = session.machine.lookup('a');
  session.rewindTo(3);
  assert.equal(session.machine.steps, 3);
  assert.equal(session.machine.lookup('b'), undefined);
  session.drain(1000);
  assert.equal(session.machine.steps, end);
  assert.equal(session.machine.lookup('a'), a);
});

test('rewind replays clicks and timers, and does not repeat effects', () => {
  const calls = [];
  const { session } = run(`let hp = 0
window "g" { button "Heal" -> hp += 10 }
hatch { every 1s { hp += 1 } }
rickroll`, { host: { openUrl: () => calls.push('open') } });
  const button = session.machine.windows[0].widgets[0];
  session.act({ kind: 'click', id: button.id });
  session.drain(1000);
  session.act({ kind: 'advance', ms: 1000 });
  session.drain(1000);
  assert.equal(session.machine.lookup('hp'), 11);
  session.rewindTo(session.machine.steps);
  assert.equal(session.machine.lookup('hp'), 11);
  assert.equal(calls.length, 1);
});

test('gui widgets reflect current values', () => {
  const { session, machine } = run(`let hp = 5
let name = ""
window "My Game" {
  label "HP: {hp}"
  button "Heal {hp}" -> hp += 10
  input name
  canvas 100, 80
}
key "space" -> hp = 0
on "key" (k) { print k }`);
  const [label, button, input, canvas] = machine.windows[0].widgets;
  assert.equal(machine.textOf(label), 'HP: 5');
  assert.equal(machine.textOf(button), 'Heal 5');
  assert.equal(canvas.width, 100);
  session.act({ kind: 'input', id: input.id, value: 'Tia' });
  assert.equal(machine.lookup('name'), 'Tia');
  session.act({ kind: 'key', key: 'space' });
  session.drain(1000);
  assert.equal(machine.lookup('hp'), 0);
  assert.equal(machine.textOf(label), 'HP: 0');
  assert.deepEqual(machine.output.map((o) => o.text), ['space']);
});
