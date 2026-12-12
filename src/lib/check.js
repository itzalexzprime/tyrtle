import { TyrtleError } from '../lang/errors.js';
import { need } from '../runtime/values.js';

// Turns a plain table of functions into library members with checked arguments.
// `spec` is a string of argument types: n number, s text, l list, a anything. "?" after it marks optional.
const TYPES = { n: 'number', s: 'string', l: 'list' };

export function define(name, spec, run) {
  const required = spec.replace(/.\?/g, '').length;
  const types = spec.replace(/\?/g, '');
  return {
    type: 'builtin',
    name,
    params: [...types],
    run(machine, args, ctx, line) {
      if (args.length < required || args.length > types.length) {
        const count = required === types.length ? `${required}` : `${required} to ${types.length}`;
        throw new TyrtleError(`${name} takes ${count} value(s), but got ${args.length}.`, line);
      }
      args.forEach((arg, i) => TYPES[types[i]] && need(arg, TYPES[types[i]], name, line));
      return run({ machine, args, ctx, line });
    },
  };
}

export const library = (name, members) => ({
  type: 'lib',
  name,
  members: Object.fromEntries(Object.entries(members).map(([key, [spec, run]]) => [key, define(`${name}.${key}`, spec, run)])),
});
