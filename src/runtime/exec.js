import { TyrtleError } from '../lang/errors.js';
import { Scope, createCell } from './scope.js';
import { binary, format, limit, listIndex, need, truthy } from './values.js';
import { evaluate, isMemory, readCell } from './eval.js';
import { TURTLE_ART, RICKROLL_URL } from './jokes.js';

const CRAWL_DELAY = 350;

// Every statement starts with a yield, so the scheduler can pause, step or stop there.
export function* runBlock(body, ctx) {
  for (const node of body) {
    yield { line: node.line };
    if (ctx.task.crawl > 0) yield { sleep: CRAWL_DELAY };
    const signal = yield* EXECUTORS[node.type](node, ctx);
    if (signal) return signal;
  }
  return null;
}

const child = (ctx) => ({ ...ctx, scope: new Scope(ctx.scope) });

function* number(node, ctx, what) {
  return need(yield* evaluate(node, ctx), 'number', what, node.line);
}

function* pause(ctx, request, line) {
  if (ctx.task.atomic > 0) throw new TyrtleError("I can't wait inside careful.", line);
  yield request;
}

// Returns a new list with one item replaced; lists are values, never edited in place.
function replaceAt(list, indices, update, line) {
  if (typeof list === 'string') throw new TyrtleError("Text can't be changed one letter at a time.", line);
  const [index, ...rest] = indices;
  listIndex(list, index, line);
  return limit(list.map((item, i) => (i !== index ? item : rest.length ? replaceAt(item, rest, update, line) : update(item))), line);
}

function* assign(node, ctx) {
  const path = [];
  let root = node.target;
  while (root.type === 'index') {
    path.unshift(root.index);
    root = root.target;
  }
  const indices = [];
  for (const part of path) indices.push(yield* evaluate(part, ctx));
  const value = yield* evaluate(node.value, ctx);
  const update = (old) => (node.op === '=' ? value : binary(node.op[0], old, value, node.line));
  const { machine } = ctx;

  if (isMemory(root, ctx)) {
    if (indices.length === 0) throw new TyrtleError('Save into one slot, like mem[0] = 5.', node.line);
    const [slot, ...rest] = indices;
    const old = machine.readMemory(slot, node.line);
    machine.writeMemory(slot, rest.length ? replaceAt(old, rest, update, node.line) : update(old), node.line);
    return;
  }
  const cell = ctx.scope.need(root.name, node.line);
  const current = node.op === '=' && !indices.length ? null : yield* readCell(cell, ctx, node.line);
  const next = indices.length ? replaceAt(current, indices, update, node.line) : update(current);
  machine.write(cell, next, node.line, { kind: 'plain' });
}

// Runs its body without letting other turtles in, and takes every change back if it fails.
function* careful(node, ctx) {
  const { machine, task } = ctx;
  const outer = task.journal;
  const journal = [];
  let failure = null;
  task.journal = journal;
  machine.undo = journal;
  task.atomic++;
  try {
    const signal = yield* runBlock(node.body, child(ctx));
    if (outer) for (const revert of journal) outer.push(revert);
    return signal;
  } catch (error) {
    if (!(error instanceof TyrtleError)) throw error;
    failure = error;
    [...journal].reverse().forEach((revert) => revert());
    machine.version++;
    machine.notes.set(error.line, 'false! rolled back');
  } finally {
    task.journal = outer;
    machine.undo = outer;
    task.atomic--;
  }
  return failure && node.otherwise ? yield* runBlock(node.otherwise, child(ctx)) : null;
}

function* loop(node, ctx, items, between) {
  for (const item of items) {
    const inner = child(ctx);
    inner.scope.define(createCell(node.name, item));
    const signal = yield* runBlock(node.body, inner);
    if (signal?.type === 'break') break;
    if (signal?.type === 'return') return signal;
    yield* between();
  }
  return null;
}

function* range(from, to) {
  for (let i = from; i <= to; i++) yield i;
}

const EXECUTORS = {
  *let(node, ctx) {
    const value = yield* evaluate(node.value, ctx);
    const cell = ctx.scope.define(createCell(node.name, null));
    ctx.machine.write(cell, value, node.line);
    if (!node.fade) return;
    const amount = yield* number(node.fade.amount, ctx, 'fades');
    ctx.machine.fade(cell, amount, yield* number(node.fade.every, ctx, 'every'), node.line);
  },
  *egg(node, ctx) {
    ctx.scope.define(createCell(node.name, null, { kind: 'egg', node: node.value, scope: ctx.scope }));
  },
  *fuzzy(node, ctx) {
    const from = Math.ceil(yield* number(node.from, ctx, 'fuzzy'));
    const to = Math.floor(yield* number(node.to, ctx, 'fuzzy'));
    if (to < from) throw new TyrtleError('A fuzzy range goes from small to big, like 5..10.', node.line);
    ctx.scope.define(createCell(node.name, from, { kind: 'fuzzy', from, to }));
  },
  *fn(node, ctx) {
    const cooldown = node.cooldown ? yield* number(node.cooldown, ctx, 'cooldown') : undefined;
    const value = { type: 'fn', name: node.name, params: node.params, body: node.body, scope: ctx.scope, cooldown, lastRun: -Infinity };
    ctx.scope.define(createCell(node.name, value, { history: [{ line: node.line, value }] }));
  },
  assign,
  *expression(node, ctx) {
    yield* evaluate(node.value, ctx);
  },
  *print(node, ctx) {
    ctx.machine.print(format(yield* evaluate(node.value, ctx)), node.line);
  },
  *if(node, ctx) {
    if (truthy(yield* evaluate(node.test, ctx))) return yield* runBlock(node.body, child(ctx));
    return node.otherwise ? yield* runBlock(node.otherwise, child(ctx)) : null;
  },
  *while(node, ctx) {
    while (truthy(yield* evaluate(node.test, ctx))) {
      const signal = yield* runBlock(node.body, child(ctx));
      if (signal?.type === 'break') break;
      if (signal?.type === 'return') return signal;
      yield { line: node.line };
    }
    return null;
  },
  *for(node, ctx) {
    const next = function* () {
      yield { line: node.line };
    };
    if (node.to) {
      const from = yield* number(node.from, ctx, 'a range');
      return yield* loop(node, ctx, range(from, yield* number(node.to, ctx, 'a range')), next);
    }
    return yield* loop(node, ctx, need(yield* evaluate(node.from, ctx), 'list', 'for', node.line), next);
  },
  *ride(node, ctx) {
    const items = need(yield* evaluate(node.list, ctx), 'list', 'ride', node.line);
    return yield* loop(node, ctx, items, () => pause(ctx, { frame: true }, node.line));
  },
  *break() {
    return { type: 'break' };
  },
  *continue() {
    return { type: 'continue' };
  },
  *return(node, ctx) {
    return { type: 'return', value: node.value ? yield* evaluate(node.value, ctx) : null };
  },
  *echo(node, ctx) {
    return yield* runBlock(node.body, ctx);
  },
  *tuck(node, ctx) {
    const cell = ctx.scope.need(node.name, node.line);
    const value = yield* readCell(cell, ctx, node.line);
    ctx.machine.setShells(cell, limit([...cell.shells, value], node.line));
    ctx.machine.notes.set(node.line, `${cell.shells.length} shell${cell.shells.length === 1 ? '' : 's'} saved`);
  },
  *pop(node, ctx) {
    const cell = ctx.scope.need(node.name, node.line);
    if (!cell.shells.length) throw new TyrtleError(`There is no shell to pop for ${node.name}. Use tuck first.`, node.line);
    if (cell.shells.length === 1) {
      throw new TyrtleError(`${node.name} has one shell, so there is nothing saved before it to go back to.`, node.line);
    }
    const rest = cell.shells.slice(0, -1);
    ctx.machine.setShells(cell, rest);
    ctx.machine.write(cell, rest[rest.length - 1], node.line, { kind: 'plain' });
  },
  *why(node, ctx) {
    const { history } = ctx.scope.need(node.name, node.line);
    const changes = history.map((change) => `line ${change.line} set it to ${format(change.value)}`).join('; ');
    ctx.machine.print(`why ${node.name}: ${changes || 'nothing has changed it yet'}`, node.line);
  },
  *use(node, ctx) {
    const library = ctx.machine.libraryNamed(node.name);
    if (!library) throw new TyrtleError(`There is no library called "${node.name}".`, node.line);
    ctx.machine.globals.define(createCell(node.name, library, { hidden: true }));
  },
  careful,
  *check(node, ctx) {
    if (truthy(yield* evaluate(node.test, ctx))) return;
    const message = node.message ? format(yield* evaluate(node.message, ctx)) : 'This check was false.';
    throw new TyrtleError(message, node.line);
  },
  *when(node, ctx) {
    ctx.machine.watch({ test: node.test, body: node.body, scope: ctx.scope });
  },
  *hatch(node, ctx) {
    ctx.machine.spawn(node.body, new Scope(ctx.scope));
  },
  *every(node, ctx) {
    const every = yield* number(node.every, ctx, 'every');
    ctx.machine.repeat(every, node.body, ctx.scope);
  },
  *wait(node, ctx) {
    const ms = yield* number(node.time, ctx, 'wait');
    yield* pause(ctx, { sleep: ms }, node.line);
  },
  *crawl(node, ctx) {
    ctx.task.crawl++;
    try {
      return yield* runBlock([node.body], ctx);
    } finally {
      ctx.task.crawl--;
    }
  },
  *turtle(node, ctx) {
    ctx.machine.print(TURTLE_ART, node.line);
  },
  *rickroll(node, ctx) {
    ctx.machine.effect('openUrl', RICKROLL_URL);
    ctx.machine.log({ kind: 'link', url: RICKROLL_URL, text: 'No new tab? Open the video here', line: node.line });
  },
  *bsod(node, ctx) {
    ctx.machine.effect('bsod');
  },
  *window(node, ctx) {
    const title = format(yield* evaluate(node.title, ctx));
    const previous = ctx.task.window;
    ctx.task.window = ctx.machine.openWindow(title);
    try {
      return yield* runBlock(node.body, child(ctx));
    } finally {
      ctx.task.window = previous;
    }
  },
  *label(node, ctx) {
    ctx.machine.addWidget(ctx.task, { kind: 'label', node: node.text, scope: ctx.scope });
  },
  *button(node, ctx) {
    ctx.machine.addWidget(ctx.task, { kind: 'button', node: node.text, body: node.body, scope: ctx.scope });
  },
  *input(node, ctx) {
    const cell = ctx.scope.find(node.name) ?? ctx.machine.globals.define(createCell(node.name, ''));
    ctx.machine.addWidget(ctx.task, { kind: 'input', name: node.name, cell, line: node.line });
  },
  *canvas(node, ctx) {
    const width = node.width ? yield* number(node.width, ctx, 'canvas') : 300;
    const height = node.height ? yield* number(node.height, ctx, 'canvas') : 200;
    ctx.machine.addWidget(ctx.task, { kind: 'canvas', width, height });
  },
  *on(node, ctx) {
    ctx.machine.listen(node.name, { params: node.params, body: node.body, scope: ctx.scope });
  },
  *key(node, ctx) {
    ctx.machine.listen(`key:${node.key}`, { params: [], body: node.body, scope: ctx.scope });
  },
};
