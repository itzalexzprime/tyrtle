import { lex } from './lexer.js';
import { createCursor } from './cursor.js';
import { parseExpression } from './expressions.js';

const ASSIGN = ['=', '+=', '-=', '*=', '/=', '%='];

function block(c, context) {
  c.expect('{', context);
  const body = statements(c, '}');
  c.expect('}', 'to close the block');
  return body;
}

// A loop body allows break and continue; a function or handler body starts over with no loop around it.
function scoped(c, loops, parse) {
  const outer = c.loops;
  c.loops = loops;
  try {
    return parse();
  } finally {
    c.loops = outer;
  }
}
const loopBlock = (c, context) => scoped(c, c.loops + 1, () => block(c, context));
const ownBlock = (c, context) => scoped(c, 0, () => block(c, context));

function jump(c, type, line) {
  if (!c.loops) c.fail(`"${type}" only works inside a loop.`);
  return { type, line };
}

// The body after "->" may be one statement or a whole block.
const action = (c) => {
  c.expect('->', 'before the action');
  return scoped(c, 0, () => (c.is('{') ? block(c, 'before the action') : [statement(c, [])]));
};

const params = (c) => {
  c.expect('(', 'before the parameters');
  const names = [];
  while (!c.accept(')')) {
    names.push(c.name('for a parameter'));
    if (!c.accept(',')) {
      c.expect(')', 'after the parameters');
      break;
    }
  }
  return names;
};

function duration(c, context) {
  const token = c.peek();
  if (token.type === 'eof') c.fail(`I expected a time ${context}.`);
  const node = parseExpression(c);
  if (node.type === 'literal' && !node.unit) c.fail('Add a unit to the time, like 2s, 500ms or 1m.', token);
  return node;
}

function fn(c, line, slow) {
  const name = c.name('after fn');
  const node = { type: 'fn', name, params: params(c), body: ownBlock(c, 'to start the function'), line };
  if (!slow) return node;
  if (!c.word('cooldown')) c.fail('A slow fn needs a cooldown after it, like: cooldown 3s');
  return { ...node, cooldown: duration(c, 'after cooldown') };
}

function declaration(c, kind, line) {
  const name = c.name(`after ${kind}`);
  c.expect('=', `after the name`);
  if (kind === 'fuzzy') {
    const from = parseExpression(c);
    c.expect('..', 'in a fuzzy range, like 5..10');
    return { type: 'fuzzy', name, from, to: parseExpression(c), line };
  }
  const value = parseExpression(c);
  if (kind === 'egg') return { type: 'egg', name, value, line };
  if (!c.word('fades')) return { type: 'let', name, value, line };
  const amount = parseExpression(c);
  c.expect('every', 'after the fade amount');
  return { type: 'let', name, value, fade: { amount, every: duration(c, 'after every') }, line };
}

function ifStatement(c, line) {
  const test = parseExpression(c);
  const body = block(c, 'after the if condition');
  let otherwise = null;
  if (c.accept('else')) otherwise = c.is('if') ? [ifStatement(c, c.next().line)] : block(c, 'after else');
  return { type: 'if', test, body, otherwise, line };
}

function forStatement(c, line) {
  const name = c.name('after for');
  c.expect('in', 'after the loop name');
  const from = parseExpression(c);
  const to = c.accept('..') ? parseExpression(c) : null;
  return { type: 'for', name, from, to, body: loopBlock(c, 'to start the loop'), line };
}

function onStatement(c, line) {
  if (c.peek().type !== 'str') c.fail('I expected a message name in quotes after "on".');
  const name = c.next().value.join('');
  const names = c.is('(') ? params(c) : [];
  return { type: 'on', name, params: names, body: ownBlock(c, 'to start the handler'), line };
}

const KEYWORD_STATEMENTS = {
  let: (c, line) => declaration(c, 'let', line),
  egg: (c, line) => declaration(c, 'egg', line),
  fuzzy: (c, line) => declaration(c, 'fuzzy', line),
  fn: (c, line) => fn(c, line, false),
  slow: (c, line) => (c.expect('fn', 'after slow'), fn(c, line, true)),
  if: ifStatement,
  for: forStatement,
  on: onStatement,
  while: (c, line) => ({ type: 'while', test: parseExpression(c), body: loopBlock(c, 'after the while condition'), line }),
  return: (c, line) => ({ type: 'return', value: c.is('}') || c.peek().nl ? null : parseExpression(c), line }),
  break: (c, line) => jump(c, 'break', line),
  continue: (c, line) => jump(c, 'continue', line),
  print: (c, line) => ({ type: 'print', value: parseExpression(c), line }),
  tuck: (c, line) => ({ type: 'tuck', name: c.name('after tuck'), line }),
  pop: (c, line) => ({ type: 'pop', name: c.name('after pop'), line }),
  why: (c, line) => ({ type: 'why', name: c.name('after why'), line }),
  use: (c, line) => ({ type: 'use', name: c.name('after use'), line }),
  careful: (c, line) => {
    const body = block(c, 'after careful');
    return { type: 'careful', body, otherwise: c.accept('else') ? block(c, 'after else') : null, line };
  },
  check: (c, line) => {
    const test = parseExpression(c);
    return { type: 'check', test, message: c.accept(',') ? parseExpression(c) : null, line };
  },
  when: (c, line) => ({ type: 'when', test: parseExpression(c), body: ownBlock(c, 'after the when condition'), line }),
  hatch: (c, line) => ({ type: 'hatch', body: ownBlock(c, 'after hatch'), line }),
  every: (c, line) => ({ type: 'every', every: duration(c, 'after every'), body: ownBlock(c, 'after the time'), line }),
  wait: (c, line) => ({ type: 'wait', time: duration(c, 'after wait'), line }),
  crawl: (c, line) => ({ type: 'crawl', body: statement(c, []), line }),
  ride: (c, line) => {
    const name = c.name('after ride');
    c.expect('in', 'after the name');
    const list = parseExpression(c);
    return { type: 'ride', name, list, body: loopBlock(c, 'to ride the wave'), line };
  },
  turtle: (c, line) => ({ type: 'turtle', line }),
  rickroll: (c, line) => ({ type: 'rickroll', line }),
  bsod: (c, line) => ({ type: 'bsod', line }),
  window: (c, line) => ({ type: 'window', title: parseExpression(c), body: block(c, 'after the window title'), line }),
  label: (c, line) => ({ type: 'label', text: parseExpression(c), line }),
  button: (c, line) => ({ type: 'button', text: parseExpression(c), body: action(c), line }),
  input: (c, line) => ({ type: 'input', name: c.name('after input'), line }),
  canvas: (c, line) => {
    if (c.is('}') || c.peek().nl) return { type: 'canvas', width: null, height: null, line };
    const width = parseExpression(c);
    c.accept(',');
    return { type: 'canvas', width, height: parseExpression(c), line };
  },
};

function echo(c, line, previous) {
  if (!c.word('last')) c.fail('Write it like this: echo last 3');
  const token = c.next();
  if (token.type !== 'num' || !Number.isInteger(token.value) || token.value < 1) c.fail('echo last needs a whole number.', token);
  const usable = previous.filter((node) => node.type !== 'echo');
  if (usable.length < token.value) {
    c.fail(`echo last ${token.value} needs ${token.value} statements before it, but there are only ${usable.length}.`, token);
  }
  return { type: 'echo', body: usable.slice(-token.value), line };
}

function statement(c, previous) {
  const token = c.peek();
  const { line } = token;
  if (token.type === 'kw') {
    if (token.value === 'echo') return (c.next(), echo(c, line, previous));
    const parse = KEYWORD_STATEMENTS[token.value];
    if (parse) return (c.next(), parse(c, line));
  }
  if (token.type === 'name' && token.value === 'key' && c.peek(1).type === 'str') {
    c.next();
    const key = c.next().value.join('');
    return { type: 'key', key, body: action(c), line };
  }
  const target = parseExpression(c);
  const op = ASSIGN.find((candidate) => c.is(candidate));
  if (!op) return { type: 'expression', value: target, line };
  c.next();
  let root = target;
  while (root.type === 'index') root = root.target;
  if (root.type !== 'name') c.fail('I can only save into a name, a list item or mem[i].', token);
  return { type: 'assign', target, op, value: parseExpression(c), line };
}

function statements(c, until) {
  const body = [];
  while (c.peek().type !== 'eof' && !(until && c.is(until))) {
    if (c.accept(';')) continue;
    body.push(statement(c, body));
  }
  return body;
}

export function parse(source) {
  return statements(createCursor(lex(source)));
}
