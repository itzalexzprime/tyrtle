import { TyrtleError } from '../lang/errors.js';

export const truthy = (value) => !(value === false || value === null || value === 0 || value === '' || value === undefined);

export function typeName(value) {
  if (value === null) return 'none';
  if (Array.isArray(value)) return 'a list';
  if (typeof value === 'number') return 'a number';
  if (typeof value === 'string') return 'text';
  if (typeof value === 'boolean') return 'true/false';
  return value.type === 'lib' ? 'a library' : 'a function';
}

export function format(value) {
  if (value === null || value === undefined) return 'none';
  if (typeof value === 'number') return String(Number.isInteger(value) ? value : Number(value.toPrecision(12)));
  if (Array.isArray(value)) {
    const shown = value.slice(0, 100).map(format).join(', ');
    return `[${shown}${value.length > 100 ? ', ...' : ''}]`;
  }
  if (typeof value === 'object') return value.type === 'lib' ? `library ${value.name}` : `fn (${(value.params ?? []).join(', ')})`;
  return String(value);
}

export function equals(a, b) {
  if (Array.isArray(a) && Array.isArray(b)) return a.length === b.length && a.every((item, i) => equals(item, b[i]));
  return a === b;
}

export function need(value, type, what, line) {
  const ok = type === 'list' ? Array.isArray(value) : typeof value === type;
  if (ok && !Number.isNaN(value)) return value;
  const wanted = { number: 'a number', string: 'text', list: 'a list' }[type];
  throw new TyrtleError(`${what} needs ${wanted}, but got ${typeName(value)}.`, line);
}

export function listIndex(list, index, line) {
  if (!Array.isArray(list) && typeof list !== 'string') throw new TyrtleError(`I can't take an item from ${typeName(list)}.`, line);
  if (!Number.isInteger(index) || index < 0 || index >= list.length) {
    throw new TyrtleError(`Index ${format(index)} is outside this list of ${list.length}.`, line);
  }
  return index;
}

export const MAX_SIZE = 100000;

const MAX_WEIGHT = 2000000;
const MAX_NESTING = 50;
const measured = new WeakMap();

// Lists can share parts, so `a = [a, a]` is tiny in memory but doubles to read. This counts what reading costs.
function measure(list) {
  let known = measured.get(list);
  if (known) return known;
  let weight = 1;
  let depth = 1;
  for (const item of list) {
    if (Array.isArray(item)) {
      const inner = measure(item);
      weight += inner.weight;
      depth = Math.max(depth, inner.depth + 1);
    } else {
      weight += typeof item === 'string' ? 1 + item.length : 1;
    }
  }
  known = { weight, depth };
  measured.set(list, known);
  return known;
}

export function limit(value, line) {
  if (value.length > MAX_SIZE) throw new TyrtleError(`That is too big: more than ${MAX_SIZE} items.`, line);
  if (Array.isArray(value)) {
    const { weight, depth } = measure(value);
    if (weight > MAX_WEIGHT || depth > MAX_NESTING) throw new TyrtleError('That list is too big or nested too deep.', line);
  }
  return value;
}

const MATH = {
  '-': (a, b) => a - b, '*': (a, b) => a * b, '/': (a, b) => a / b, '%': (a, b) => a % b,
  '<': (a, b) => a < b, '>': (a, b) => a > b, '<=': (a, b) => a <= b, '>=': (a, b) => a >= b,
};

export function binary(op, a, b, line) {
  if (op === '==') return equals(a, b);
  if (op === '!=') return !equals(a, b);
  if (op === '+') {
    if (typeof a === 'number' && typeof b === 'number') return a + b;
    if (Array.isArray(a) && Array.isArray(b)) return limit([...a, ...b], line);
    if (typeof a === 'string' || typeof b === 'string') return limit(format(a) + format(b), line);
    throw new TyrtleError(`I can't add ${typeName(a)} and ${typeName(b)}.`, line);
  }
  const comparingText = typeof a === 'string' && typeof b === 'string' && /[<>]/.test(op);
  if (!comparingText) {
    need(a, 'number', `"${op}"`, line);
    need(b, 'number', `"${op}"`, line);
    if ((op === '/' || op === '%') && b === 0) throw new TyrtleError("I can't divide by zero.", line);
  }
  return MATH[op](a, b);
}
