// math, text, list, random, time, color and storage.
import { TyrtleError } from '../lang/errors.js';
import { MAX_SIZE, format, limit, listIndex } from '../runtime/values.js';
import { callValue } from '../runtime/eval.js';
import { library } from './check.js';

// Checks the size of the result before building it.
function joined(parts, by, line) {
  const size = parts.reduce((sum, part) => sum + part.length, 0) + by.length * Math.max(0, parts.length - 1);
  if (size > MAX_SIZE) throw new TyrtleError(`That is too big: more than ${MAX_SIZE} letters.`, line);
  return parts.join(by);
}

const oneNumber = (fn) => ['n', ({ args: [x], line }) => {
  const result = fn(x);
  if (Number.isNaN(result)) throw new TyrtleError(`That math has no answer for ${format(x)}.`, line);
  return result;
}];

const math = library('math', {
  floor: oneNumber(Math.floor),
  ceil: oneNumber(Math.ceil),
  round: oneNumber(Math.round),
  abs: oneNumber(Math.abs),
  sqrt: oneNumber(Math.sqrt),
  sin: oneNumber((deg) => Math.sin((deg * Math.PI) / 180)),
  cos: oneNumber((deg) => Math.cos((deg * Math.PI) / 180)),
  pow: ['nn', ({ args: [a, b] }) => a ** b],
  min: ['nn?n?n?n?', ({ args }) => Math.min(...args)],
  max: ['nn?n?n?n?', ({ args }) => Math.max(...args)],
  clamp: ['nnn', ({ args: [x, low, high] }) => Math.min(high, Math.max(low, x))],
  pi: ['', () => Math.PI],
});

const text = library('text', {
  upper: ['s', ({ args: [s] }) => s.toUpperCase()],
  lower: ['s', ({ args: [s] }) => s.toLowerCase()],
  trim: ['s', ({ args: [s] }) => s.trim()],
  split: ['ss', ({ args: [s, by], line }) => limit(s.split(by), line)],
  contains: ['ss', ({ args: [s, part] }) => s.includes(part)],
  replace: ['sss', ({ args: [s, from, to], line }) => joined(s.split(from), to, line)],
  slice: ['snn?', ({ args: [s, from, to] }) => s.slice(from, to)],
  number: ['s', ({ args: [s], line }) => {
    const value = Number(s);
    if (s.trim() === '' || Number.isNaN(value)) throw new TyrtleError(`"${s}" is not a number.`, line);
    return value;
  }],
  of: ['a', ({ args: [value] }) => format(value)],
});

function* each(list, fn, ctx, line, keep) {
  const out = [];
  for (const item of list) out.push(keep(item, yield* callValue(fn, [item], ctx, line)));
  return out;
}

const compare = (a, b) => (typeof a === 'number' && typeof b === 'number' ? a - b : format(a).localeCompare(format(b)));

const list = library('list', {
  push: ['la', ({ args: [l, item], line }) => limit([...l, item], line)],
  remove: ['ln', ({ args: [l, at], line }) => (listIndex(l, at, line), l.filter((_, i) => i !== at))],
  slice: ['lnn?', ({ args: [l, from, to] }) => l.slice(from, to)],
  reverse: ['l', ({ args: [l] }) => [...l].reverse()],
  sort: ['l', ({ args: [l] }) => [...l].sort(compare)],
  contains: ['la', ({ args: [l, item] }) => l.some((other) => format(other) === format(item))],
  find: ['la', ({ args: [l, item] }) => l.findIndex((other) => format(other) === format(item))],
  join: ['ls?', ({ args: [l, by = ', '], line }) => joined(l.map(format), by, line)],
  sum: ['l', ({ args: [l], line }) => l.reduce((total, n) => total + numeric(n, line), 0)],
  range: ['nn', ({ args: [from, to], line }) => {
    if (to - from >= 100000) throw new TyrtleError('That list would be too big.', line);
    return Array.from({ length: Math.max(0, Math.floor(to - from) + 1) }, (_, i) => from + i);
  }],
  map: ['la', ({ args: [l, fn], ctx, line }) => each(l, fn, ctx, line, (_, result) => result)],
  filter: ['la', ({ args: [l, fn], ctx, line }) => (function* () {
    const flags = yield* each(l, fn, ctx, line, (item, result) => [item, result]);
    return flags.filter(([, result]) => result).map(([item]) => item);
  })()],
});

function numeric(value, line) {
  if (typeof value === 'number') return value;
  throw new TyrtleError('list.sum needs a list of numbers.', line);
}

const random = library('random', {
  int: ['nn', ({ machine, args: [low, high] }) => Math.ceil(low) + Math.floor(machine.random() * (Math.floor(high) - Math.ceil(low) + 1))],
  float: ['', ({ machine }) => machine.random()],
  chance: ['n', ({ machine, args: [percent] }) => machine.random() * 100 < percent],
  pick: ['l', ({ machine, args: [l], line }) => {
    if (!l.length) throw new TyrtleError('There is nothing to pick from an empty list.', line);
    return l[Math.floor(machine.random() * l.length)];
  }],
  shuffle: ['l', ({ machine, args: [l] }) => l
    .map((item) => [machine.random(), item])
    .sort((a, b) => a[0] - b[0])
    .map(([, item]) => item)],
});

// The clock is the program's start time plus its own virtual time, so replays agree.
const at = (machine) => new Date(machine.startedAt + machine.now);
const time = library('time', {
  seconds: ['', ({ machine }) => machine.now / 1000],
  hour: ['', ({ machine }) => at(machine).getHours()],
  minute: ['', ({ machine }) => at(machine).getMinutes()],
  year: ['', ({ machine }) => at(machine).getFullYear()],
});

const hex = (n) => Math.round(Math.min(255, Math.max(0, n))).toString(16).padStart(2, '0');
const color = library('color', {
  rgb: ['nnn', ({ args }) => `#${args.map(hex).join('')}`],
  hsl: ['nnn', ({ args: [h, s, l] }) => `hsl(${h}, ${s}%, ${l}%)`],
  random: ['', ({ machine }) => `#${[0, 1, 2].map(() => hex(machine.random() * 255)).join('')}`],
  turtle: ['', () => '#2f9e63'],
});

const storage = library('storage', {
  has: ['s', ({ machine, args: [name] }) => machine.files.has(name)],
  keys: ['', ({ machine }) => [...machine.files.keys()]],
  remove: ['s', ({ machine, args: [name] }) => {
    machine.store(name, undefined);
    return null;
  }],
});

export const BASIC = { math, text, list, random, time, color, storage };
