import { lex } from './lexer.js';
import { createCursor } from './cursor.js';

const BINARY = [['or', '||'], ['and', '&&'], ['==', '!='], ['<', '>', '<=', '>='], ['+', '-'], ['*', '/', '%']];
const CANONICAL = { '||': 'or', '&&': 'and' };

export function parseExpression(c, level = 0) {
  if (level === BINARY.length) return parseUnary(c);
  let left = parseExpression(c, level + 1);
  for (;;) {
    const token = c.peek();
    // A "-" that starts a new line begins a new statement, not a subtraction.
    if (!BINARY[level].some((op) => c.is(op)) || (token.nl && token.value === '-')) return left;
    c.next();
    const op = CANONICAL[token.value] ?? token.value;
    left = { type: 'binary', op, left, right: parseExpression(c, level + 1), line: token.line };
  }
}

function parseUnary(c) {
  const token = c.accept('-') ?? c.accept('not') ?? c.accept('!');
  if (!token) return parsePostfix(c);
  return { type: 'unary', op: token.value === '-' ? '-' : 'not', value: parseUnary(c), line: token.line };
}

function parseList(c, close, context) {
  const items = [];
  while (!c.accept(close)) {
    items.push(parseExpression(c));
    if (!c.accept(',')) {
      c.expect(close, context);
      break;
    }
  }
  return items;
}

function parsePostfix(c) {
  let node = parsePrimary(c);
  for (;;) {
    const token = c.peek();
    if (!token.nl && c.accept('(')) {
      node = { type: 'call', callee: node, args: parseList(c, ')', 'to close the call'), line: token.line };
    } else if (!token.nl && c.accept('[')) {
      const index = parseExpression(c);
      c.expect(']', 'to close the index');
      node = { type: 'index', target: node, index, line: token.line };
    } else if (c.accept('.')) {
      const member = c.peek();
      if (member.type !== 'name' && member.type !== 'kw') c.fail('I expected a name after the dot.');
      c.next();
      node = { type: 'member', target: node, name: member.value, line: token.line };
    } else {
      return node;
    }
  }
}

function parseText(c, token) {
  const parts = token.value.map((part) => {
    if (typeof part === 'string') return part;
    const inner = createCursor(lex(part.code).map((t) => ({ ...t, line: part.line })));
    const expression = parseExpression(inner);
    if (inner.peek().type !== 'eof') inner.fail(`I could not read {${part.code}} inside this text.`);
    return expression;
  });
  return { type: 'text', parts, line: token.line };
}

function parsePrimary(c) {
  const token = c.next();
  const { line } = token;
  if (token.type === 'num' || token.type === 'dur') return { type: 'literal', value: token.value, unit: token.type === 'dur', line };
  if (token.type === 'str') return parseText(c, token);
  if (token.type === 'name') {
    if (token.value === 'peek' && c.is('(')) {
      c.next();
      const name = c.name('inside peek');
      c.expect(',', 'after the name in peek');
      const back = parseExpression(c);
      c.expect(')', 'to close peek');
      return { type: 'peek', name, back, line };
    }
    return { type: 'name', name: token.value, line };
  }
  if (token.value === 'true' || token.value === 'false') return { type: 'literal', value: token.value === 'true', line };
  if (token.value === 'none') return { type: 'literal', value: null, line };
  if (token.value === 'input' || token.value === 'label') return { type: 'name', name: token.value, line };
  if (token.type === 'op' && token.value === '(') {
    const inner = parseExpression(c);
    c.expect(')', 'to close the bracket');
    return inner;
  }
  if (token.type === 'op' && token.value === '[') return { type: 'list', items: parseList(c, ']', 'to close the list'), line };
  return c.fail(`I expected a value here, but found ${c.describe(token)}.`, token);
}
