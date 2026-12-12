import { TyrtleError } from './errors.js';

// A small reading head over the token list, shared by both halves of the parser.
export function createCursor(tokens) {
  let index = 0;
  const peek = (offset = 0) => tokens[Math.min(index + offset, tokens.length - 1)];
  const next = () => {
    const token = peek();
    if (token.type !== 'eof') index++;
    return token;
  };
  const is = (value, offset = 0) => (peek(offset).type === 'op' || peek(offset).type === 'kw') && peek(offset).value === value;
  const accept = (value) => (is(value) ? next() : null);
  const describe = (token) => (token.type === 'str' ? 'some text' : token.type === 'eof' ? 'the end' : `"${token.value}"`);
  const fail = (message, token = peek()) => {
    throw new TyrtleError(message, token.line);
  };
  const expect = (value, context) => accept(value) ?? fail(`I expected "${value}" ${context}, but found ${describe(peek())}.`);
  const name = (context) => (peek().type === 'name' ? next().value : fail(`I expected a name ${context}, but found ${describe(peek())}.`));
  const word = (value) => (peek().type === 'name' && peek().value === value ? next() : null);
  return { peek, next, is, accept, expect, name, word, fail, describe, loops: 0 };
}
