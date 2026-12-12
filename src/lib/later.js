// game, physics, vector, json, chart and particles.
import { TyrtleError } from '../lang/errors.js';
import { format, limit } from '../runtime/values.js';
import { library } from './check.js';
import { addShape } from './graphics.js';

function spriteShape(machine, id, line) {
  const shape = machine.sprites[id];
  if (!shape) throw new TyrtleError(`There is no sprite ${format(id)}.`, line);
  return shape;
}

// A sprite is a box on the canvas that stays there and can be moved.
const game = library('game', {
  sprite: ['nnnns?', ({ machine, args: [x, y, w, h, color = '#2f9e63'], line }) => {
    const shape = { kind: 'box', x, y, w, h, color };
    addShape(machine, shape, line);
    machine.sprites.push(shape);
    return machine.sprites.length - 1;
  }],
  move: ['nnn', ({ machine, args: [id, dx, dy], line }) => {
    const shape = spriteShape(machine, id, line);
    Object.assign(shape, { x: shape.x + dx, y: shape.y + dy });
    return null;
  }],
  place: ['nnn', ({ machine, args: [id, x, y], line }) => {
    Object.assign(spriteShape(machine, id, line), { x, y });
    return null;
  }],
  x: ['n', ({ machine, args: [id], line }) => spriteShape(machine, id, line).x],
  y: ['n', ({ machine, args: [id], line }) => spriteShape(machine, id, line).y],
  touching: ['nn', ({ machine, args: [a, b], line }) => {
    const p = spriteShape(machine, a, line);
    const q = spriteShape(machine, b, line);
    return p.x < q.x + q.w && q.x < p.x + p.w && p.y < q.y + q.h && q.y < p.y + p.h;
  }],
});

function numbers(list, line) {
  if (list.every((item) => typeof item === 'number')) return list;
  throw new TyrtleError('This needs a list of numbers.', line);
}

function pair(a, b, line, op) {
  if (a.length !== b.length) throw new TyrtleError('Those two vectors are different sizes.', line);
  numbers(b, line);
  return numbers(a, line).map((value, i) => op(value, b[i]));
}

const vector = library('vector', {
  add: ['ll', ({ args: [a, b], line }) => pair(a, b, line, (x, y) => x + y)],
  sub: ['ll', ({ args: [a, b], line }) => pair(a, b, line, (x, y) => x - y)],
  scale: ['ln', ({ args: [a, k], line }) => numbers(a, line).map((x) => x * k)],
  dot: ['ll', ({ args: [a, b], line }) => pair(a, b, line, (x, y) => x * y).reduce((sum, x) => sum + x, 0)],
  length: ['l', ({ args: [a], line }) => Math.hypot(...numbers(a, line))],
  distance: ['ll', ({ args: [a, b], line }) => Math.hypot(...pair(a, b, line, (x, y) => x - y))],
});

const physics = library('physics', {
  // Returns [new position, new velocity] after `seconds` of acceleration.
  step: ['llln', ({ args: [position, velocity, pull, seconds], line }) => {
    const nextVelocity = pair(velocity, pull, line, (v, a) => v + a * seconds);
    return [pair(position, nextVelocity, line, (p, v) => p + v * seconds), nextVelocity];
  }],
  // Flips and damps a velocity part when it hits a wall.
  bounce: ['nn?', ({ args: [speed, keep = 0.8] }) => -speed * keep],
});

function fromJson(value) {
  if (Array.isArray(value)) return value.map(fromJson);
  if (value && typeof value === 'object') return Object.entries(value).map(([key, item]) => [key, fromJson(item)]);
  return value;
}

// Tyrtle has no maps, so a JSON object is read as a list of [name, value] pairs.
const json = library('json', {
  write: ['a', ({ args: [value], line }) => limit(JSON.stringify(value, (_, v) => (v?.type ? format(v) : v)), line)],
  read: ['s', ({ args: [source], line }) => {
    try {
      return fromJson(JSON.parse(source));
    } catch {
      throw new TyrtleError('That text is not valid JSON.', line);
    }
  }],
});

const PALETTE = ['#ff6a2b', '#1f2f5c', '#1d6b4f', '#9a3d0c', '#5f6c7e'];

const chart = library('chart', {
  bar: ['ln?n?', ({ machine, args: [values, width = 300, height = 200], line }) => {
    const top = Math.max(1, ...numbers(values, line));
    const slot = width / values.length;
    values.forEach((value, i) => {
      const h = (Math.max(0, value) / top) * (height - 20);
      addShape(machine, { kind: 'box', x: i * slot + 2, y: height - h, w: Math.max(1, slot - 4), h, color: PALETTE[i === values.length - 1 ? 0 : 1] }, line);
    });
    return null;
  }],
  line: ['ln?n?', ({ machine, args: [values, width = 300, height = 200], line }) => {
    const top = Math.max(1, ...numbers(values, line));
    const point = (i) => ({ x: (i / Math.max(1, values.length - 1)) * width, y: height - (values[i] / top) * (height - 20) });
    values.slice(1).forEach((_, i) => {
      const [a, b] = [point(i), point(i + 1)];
      addShape(machine, { kind: 'line', x: a.x, y: a.y, x2: b.x, y2: b.y, color: PALETTE[0], width: 2 }, line);
    });
    return null;
  }],
});

const particles = library('particles', {
  burst: ['nns?n?', ({ machine, args: [x, y, color = '#ff6a2b', count = 20], line }) => {
    for (let i = 0; i < Math.min(count, 200); i++) {
      const angle = machine.random() * Math.PI * 2;
      const speed = 1 + machine.random() * 3;
      const shape = { kind: 'circle', x, y, r: 2, color };
      addShape(machine, shape, line);
      machine.particles.push({ shape, dx: Math.cos(angle) * speed, dy: Math.sin(angle) * speed, life: 30 });
    }
    return null;
  }],
  // Moves every particle one frame and drops the ones that have faded out.
  step: ['', ({ machine }) => {
    machine.particles = machine.particles.map((p) => {
      Object.assign(p.shape, { x: p.shape.x + p.dx, y: p.shape.y + p.dy });
      return { ...p, dy: p.dy + 0.1, life: p.life - 1 };
    });
    const dead = new Set(machine.particles.filter((p) => p.life <= 0).map((p) => p.shape));
    machine.particles = machine.particles.filter((p) => p.life > 0);
    if (dead.size) machine.shapes = machine.shapes.filter((shape) => !dead.has(shape));
    return null;
  }],
  count: ['', ({ machine }) => machine.particles.length],
});

export const LATER = { game, physics, vector, json, chart, particles };
