// Things every program has without `use`.
import { TyrtleError } from '../lang/errors.js';
import { typeName } from '../runtime/values.js';
import { define } from './check.js';

export const BUILTINS = {
  len: define('len', 'a', ({ args: [value], line }) => {
    if (typeof value === 'string' || Array.isArray(value)) return value.length;
    throw new TyrtleError(`len needs a list or text, but got ${typeName(value)}.`, line);
  }),
  load: define('load', 's', ({ machine, args: [name] }) => machine.files.get(name) ?? null),
  store: define('store', 'sa', ({ machine, args: [name, value] }) => {
    machine.files.set(name, value);
    machine.effect('store', name, value);
    return null;
  }),
  pond: {
    type: 'lib',
    name: 'pond',
    members: {
      drop: {
        type: 'builtin',
        name: 'pond.drop',
        run(machine, [message, ...args], ctx, line) {
          if (typeof message !== 'string') throw new TyrtleError('pond.drop needs a message name in quotes first.', line);
          machine.drop(message, args);
          return null;
        },
      },
    },
  },
};
