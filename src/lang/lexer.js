import { TyrtleError } from './errors.js';

export const KEYWORDS = new Set(('let fn return while for in if else break continue print tuck pop careful check when hatch every wait ' +
  'crawl egg fuzzy ride slow echo on why use true false none and or not turtle rickroll bsod window label button input canvas').split(' '));

const OPERATORS = ['..', '->', '==', '!=', '<=', '>=', '+=', '-=', '*=', '/=', '%=', '&&', '||',
  '+', '-', '*', '/', '%', '<', '>', '=', '!', '(', ')', '{', '}', '[', ']', ',', '.', ';'];
const ESCAPES = { n: '\n', t: '\t', '"': '"', '\\': '\\', '{': '{', '}': '}' };
const UNITS = { ms: 1, s: 1000, m: 60000 };

// With `tolerant`, never throws and keeps comments: the editor uses that to highlight.
export function lex(source, { tolerant = false } = {}) {
  const tokens = [];
  let pos = 0;
  let line = 1;
  let newline = true;

  const push = (type, value, start, extra = {}) => {
    tokens.push({ type, value, line, start, end: pos, nl: newline, ...extra });
    newline = false;
  };
  const match = (pattern) => {
    pattern.lastIndex = pos;
    return pattern.exec(source)?.[0];
  };

  const readString = () => {
    const start = pos++;
    const parts = [''];
    while (pos < source.length && source[pos] !== '"' && source[pos] !== '\n') {
      if (source[pos] === '\\') {
        parts[parts.length - 1] += ESCAPES[source[pos + 1]] ?? source[pos + 1] ?? '';
        pos += 2;
      } else if (source[pos] === '{') {
        const close = source.indexOf('}', pos + 1);
        const end = source.indexOf('\n', pos);
        if (close < 0 || (end >= 0 && close > end)) {
          parts[parts.length - 1] += source[pos++];
          continue;
        }
        parts.push({ code: source.slice(pos + 1, close), line }, '');
        pos = close + 1;
      } else {
        parts[parts.length - 1] += source[pos++];
      }
    }
    if (source[pos] === '"') pos++;
    else if (!tolerant) throw new TyrtleError('This text is missing its closing quote.', line);
    push('str', parts, start);
  };

  while (pos < source.length) {
    const ch = source[pos];
    if (ch === '\n') {
      line++;
      pos++;
      newline = true;
    } else if (/\s/.test(ch)) {
      pos++;
    } else if (source.startsWith('//', pos)) {
      const start = pos;
      while (pos < source.length && source[pos] !== '\n') pos++;
      if (tolerant) tokens.push({ type: 'comment', line, start, end: pos });
    } else if (ch === '"') {
      readString();
    } else if (/\d/.test(ch)) {
      const start = pos;
      const text = match(/\d+(\.\d+)?/y);
      pos += text.length;
      const unit = match(/(ms|s|m)(?![\w])/y);
      if (unit) {
        pos += unit.length;
        push('dur', Number(text) * UNITS[unit], start);
      } else {
        push('num', Number(text), start);
      }
    } else if (/[\p{L}_]/u.test(ch)) {
      const start = pos;
      const word = match(/[\p{L}\p{N}_]+/uy);
      pos += word.length;
      push(KEYWORDS.has(word) ? 'kw' : 'name', word, start);
    } else {
      const op = OPERATORS.find((candidate) => source.startsWith(candidate, pos));
      const start = pos;
      if (op) {
        pos += op.length;
        push('op', op, start);
      } else if (tolerant) {
        pos++;
      } else {
        throw new TyrtleError(`I don't know the symbol "${ch}".`, line);
      }
    }
  }
  tokens.push({ type: 'eof', value: 'end of program', line, start: pos, end: pos, nl: true });
  return tokens;
}
