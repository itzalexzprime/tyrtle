import { TyrtleError } from '../lang/errors.js';
import { Scope, createCell } from './scope.js';
import { binary, format, limit, listIndex, need, truthy, typeName } from './values.js';
import { runBlock } from './exec.js';
import { BUILTINS } from '../lib/builtins.js';

const MAX_DEPTH = 200;

export function* readCell(cell, ctx, line) {
  // Another turtle may be in the middle of hatching this egg: wait for it.
  while (cell.kind === 'egg' && cell.hatching && cell.hatching !== ctx.task) yield { frame: true };
  if (cell.kind === 'egg') {
    if (cell.hatching) throw new TyrtleError(`The egg "${cell.name}" needs itself to hatch.`, line);
    // A label or condition only looks: it works the value out without hatching the egg.
    if (ctx.machine.reading !== null) return yield* evaluate(cell.node, { ...ctx, scope: cell.scope });
    cell.hatching = ctx.task;
    try {
      const value = yield* evaluate(cell.node, { ...ctx, scope: cell.scope });
      ctx.machine.write(cell, value, cell.node.line, { kind: 'plain' });
    } finally {
      cell.hatching = null;
    }
  }
  if (cell.kind === 'fuzzy') cell.value = cell.from + Math.floor(ctx.machine.random() * (cell.to - cell.from + 1));
  return cell.value;
}

export function* callValue(callee, args, ctx, line) {
  if (callee?.type === 'builtin') {
    const result = callee.run(ctx.machine, args, ctx, line);
    const value = result && typeof result.next === 'function' ? yield* result : result ?? null;
    return Array.isArray(value) ? limit(value, line) : value;
  }
  if (callee?.type !== 'fn') throw new TyrtleError(`I can't call ${typeName(callee)}.`, line);
  if (args.length !== callee.params.length) {
    throw new TyrtleError(`${callee.name} takes ${callee.params.length} value(s), but got ${args.length}.`, line);
  }
  if (callee.cooldown !== undefined) {
    if (ctx.machine.now - callee.lastRun < callee.cooldown) return null;
    ctx.machine.startCooldown(callee);
  }
  if (ctx.task.depth >= MAX_DEPTH) throw new TyrtleError(`Functions went too deep: ${callee.name} keeps calling itself.`, line);
  const scope = new Scope(callee.scope);
  callee.params.forEach((name, i) => scope.define(createCell(name, args[i])));
  ctx.task.depth++;
  try {
    const signal = yield* runBlock(callee.body, { ...ctx, scope });
    return signal?.type === 'return' ? signal.value : null;
  } finally {
    ctx.task.depth--;
  }
}

function* evaluateAll(nodes, ctx) {
  const values = [];
  for (const node of nodes) values.push(yield* evaluate(node, ctx));
  return values;
}

export const isMemory = (node, ctx) => node.type === 'name' && node.name === 'mem' && !ctx.scope.find('mem');

const EVALUATORS = {
  *literal(node) {
    return node.value;
  },
  *name(node, ctx) {
    const cell = ctx.scope.find(node.name);
    if (cell) return yield* readCell(cell, ctx, node.line);
    if (node.name === 'mem') return [...ctx.machine.mem];
    if (Object.hasOwn(BUILTINS, node.name)) return BUILTINS[node.name];
    if (ctx.machine.libraryNamed(node.name)) throw new TyrtleError(`Add "use ${node.name}" before using ${node.name}.`, node.line);
    return ctx.scope.need(node.name, node.line).value;
  },
  *text(node, ctx) {
    let text = '';
    for (const part of node.parts) text += typeof part === 'string' ? part : format(yield* evaluate(part, ctx));
    return text;
  },
  *list(node, ctx) {
    return limit(yield* evaluateAll(node.items, ctx), node.line);
  },
  *unary(node, ctx) {
    const value = yield* evaluate(node.value, ctx);
    return node.op === 'not' ? !truthy(value) : -need(value, 'number', '"-"', node.line);
  },
  *binary(node, ctx) {
    const left = yield* evaluate(node.left, ctx);
    if (node.op === 'and') return truthy(left) ? truthy(yield* evaluate(node.right, ctx)) : false;
    if (node.op === 'or') return truthy(left) ? true : truthy(yield* evaluate(node.right, ctx));
    return binary(node.op, left, yield* evaluate(node.right, ctx), node.line);
  },
  *index(node, ctx) {
    if (isMemory(node.target, ctx)) return ctx.machine.readMemory(yield* evaluate(node.index, ctx), node.line);
    const target = yield* evaluate(node.target, ctx);
    const index = yield* evaluate(node.index, ctx);
    return target[listIndex(target, index, node.line)];
  },
  *member(node, ctx) {
    const target = yield* evaluate(node.target, ctx);
    if (target?.type !== 'lib') throw new TyrtleError(`${typeName(target)} has nothing called "${node.name}".`, node.line);
    if (!Object.hasOwn(target.members, node.name)) {
      throw new TyrtleError(`The ${target.name} library has nothing called "${node.name}".`, node.line);
    }
    return target.members[node.name];
  },
  *call(node, ctx) {
    const callee = yield* evaluate(node.callee, ctx);
    const args = yield* evaluateAll(node.args, ctx);
    return yield* callValue(callee, args, ctx, node.line);
  },
  *peek(node, ctx) {
    const cell = ctx.scope.need(node.name, node.line);
    const back = yield* evaluate(node.back, ctx);
    const count = cell.shells.length;
    if (!Number.isInteger(back) || back < 0 || back >= count) {
      throw new TyrtleError(`There is no shell ${format(back)} for ${node.name}. It has ${count} save(s).`, node.line);
    }
    return cell.shells[count - 1 - back];
  },
};

export function evaluate(node, ctx) {
  return EVALUATORS[node.type](node, ctx);
}
