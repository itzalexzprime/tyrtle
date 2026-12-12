import { KEYWORDS, lex } from '../lang/lexer.js';
import { LIBRARIES } from '../lib/index.js';
import { BUILTINS } from '../lib/builtins.js';

const EXTRA = ['peek', 'mem', 'last', 'cooldown', 'fades', 'key'];

// Suggestions for the word that ends at `position`.
export function suggest(source, position) {
  const before = source.slice(0, position);
  const member = /([A-Za-z_]+)\.([A-Za-z_]*)$/.exec(before);
  const word = member ? member[2] : /[\p{L}_][\p{L}\p{N}_]*$/u.exec(before)?.[0] ?? '';
  const from = position - word.length;
  const libraries = { ...LIBRARIES, pond: BUILTINS.pond };
  let pool;
  if (member) {
    pool = Object.hasOwn(libraries, member[1]) ? Object.keys(libraries[member[1]].members) : [];
  } else {
    if (word.length < 2) return { from, items: [] };
    const names = lex(source, { tolerant: true }).filter((t) => t.type === 'name' && t.end !== position).map((t) => t.value);
    pool = [...KEYWORDS, ...EXTRA, ...Object.keys(BUILTINS), ...Object.keys(LIBRARIES), ...names];
  }
  const items = [...new Set(pool)].filter((item) => item.startsWith(word) && item !== word).sort().slice(0, 8);
  return { from, items };
}
