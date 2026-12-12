import { TyrtleError } from '../lang/errors.js';
import { Scope, createCell } from './scope.js';
import { runBlock } from './exec.js';
import { evaluate } from './eval.js';
import { format, truthy } from './values.js';
import { LIBRARIES } from '../lib/index.js';

const MEMORY_SIZE = 1024;
const MAX_TASKS = 500;
const MAX_OUTPUT = 500;
const MAX_HISTORY = 8;
const URGENT_STEPS = 1000;

// Runs one program. Time and randomness are inputs, so the same inputs always replay the same run.
export class Machine {
  constructor(program, { seed = 1, host = {}, files = {}, startedAt = 0 } = {}) {
    Object.assign(this, { host, startedAt, muted: false, seed: seed >>> 0 });
    Object.assign(this, { now: 0, steps: 0, version: 0, line: 0, nextId: 1, undo: null, error: null, lastChange: null });
    this.files = new Map(Object.entries(files));
    this.globals = new Scope();
    this.mem = new Array(MEMORY_SIZE).fill(0);
    this.output = [];
    this.notes = new Map();
    this.shapes = [];
    this.windows = [];
    this.tasks = [];
    this.timers = [];
    this.watchers = [];
    this.handlers = new Map();
    this.pen = { x: 0, y: 0, angle: -90, down: true, color: '#1f2f5c', width: 2 };
    this.sprites = [];
    this.particles = [];
    this.spawn(program, this.globals);
  }

  // --- tasks and time -------------------------------------------------

  spawn(body, scope, { urgent = false, onDone } = {}) {
    if (this.tasks.length >= MAX_TASKS) throw new TyrtleError('Too many turtles are running at once.', this.line);
    const task = { wakeAt: 0, frame: false, urgent: urgent ? URGENT_STEPS : 0, crawl: 0, atomic: 0, depth: 0, window: null, onDone };
    task.gen = runBlock(body, { machine: this, task, scope });
    this.tasks = [...this.tasks, task];
    return task;
  }

  runnable(task) {
    return !task.frame && task.wakeAt <= this.now;
  }

  // A careful block goes first, then event handlers, then everyone else in turn.
  pick() {
    return this.tasks.find((task) => task.atomic > 0)
      ?? this.tasks.find((task) => task.urgent > 0 && this.runnable(task))
      ?? this.tasks.find((task) => this.runnable(task));
  }

  step() {
    if (this.error) return false;
    const task = this.pick();
    if (!task) return false;
    this.steps++;
    try {
      const { value, done } = task.gen.next();
      if (task.urgent > 0) task.urgent--;
      else this.tasks = [...this.tasks.filter((other) => other !== task), task];
      if (done) {
        this.tasks = this.tasks.filter((other) => other !== task);
        task.onDone?.();
      } else if (value.sleep !== undefined) {
        task.wakeAt = this.now + value.sleep;
      } else if (value.frame) {
        task.frame = true;
      } else {
        this.line = value.line;
      }
      if (task.atomic === 0) this.checkWatchers();
    } catch (error) {
      this.fail(error);
    }
    return true;
  }

  advance(ms) {
    if (this.error) return;
    const target = this.now + ms;
    try {
      for (;;) {
        const [due] = this.timers.filter((timer) => timer.next <= target).sort((a, b) => a.next - b.next);
        if (!due) break;
        this.now = due.next;
        due.next += due.every;
        due.fire();
      }
      this.now = target;
      this.tasks.forEach((task) => (task.frame = false));
      this.checkWatchers();
    } catch (error) {
      this.fail(error);
    }
  }

  repeat(every, body, scope) {
    if (every < 10) throw new TyrtleError('"every" needs at least 10ms.', this.line);
    const timer = { every, next: this.now + every, keepAlive: true, running: false };
    timer.fire = () => {
      if (timer.running) return;
      timer.running = true;
      this.spawn(body, new Scope(scope), { onDone: () => (timer.running = false) });
    };
    this.timers.push(timer);
  }

  fade(cell, amount, every, line) {
    if (every < 10) throw new TyrtleError('"every" needs at least 10ms.', line);
    const timer = { every, next: this.now + every, keepAlive: false };
    timer.fire = () => {
      if (typeof cell.value === 'number' && cell.value > 0) this.write(cell, Math.max(0, cell.value - amount), line);
    };
    this.timers.push(timer);
  }

  nextWake() {
    const times = [...this.timers.map((timer) => timer.next), ...this.tasks.map((task) => (task.frame ? this.now + 16 : task.wakeAt))];
    return times.length ? Math.max(0, Math.min(...times) - this.now) : null;
  }

  status() {
    if (this.error) return 'error';
    if (this.pick()) return 'running';
    if (this.tasks.length || this.timers.some((timer) => timer.keepAlive)) return 'waiting';
    const listening = this.windows.length > 0 || [...this.handlers.keys()].some((name) => name.startsWith('key'));
    return listening ? 'waiting' : 'done';
  }

  // --- state changes --------------------------------------------------

  write(cell, value, line, extra = {}) {
    const before = { value: cell.value, history: cell.history, kind: cell.kind };
    this.undo?.push(() => Object.assign(cell, before));
    Object.assign(cell, extra, { value, history: [...cell.history, { line, value }].slice(-MAX_HISTORY) });
    this.lastChange = { name: cell.name, line };
    this.version++;
  }

  setShells(cell, shells) {
    const before = cell.shells;
    this.undo?.push(() => (cell.shells = before));
    cell.shells = shells;
  }

  slot(index, line) {
    if (Number.isInteger(index) && index >= 0 && index < MEMORY_SIZE) return index;
    throw new TyrtleError(`Memory slots go from 0 to ${MEMORY_SIZE - 1}, so there is no slot ${format(index)}.`, line);
  }

  readMemory(index, line) {
    return this.mem[this.slot(index, line)];
  }

  writeMemory(index, value, line) {
    const slot = this.slot(index, line);
    const before = this.mem[slot];
    this.undo?.push(() => (this.mem[slot] = before));
    this.mem[slot] = value;
    this.version++;
  }

  // --- events ----------------------------------------------------------

  watch(watcher) {
    this.watchers.push({ ...watcher, last: false });
    this.version++;
  }

  // Works out an expression right away, for `when` conditions and widget labels.
  evaluateNow(node, scope) {
    const task = { depth: 0, atomic: 1, crawl: 0, window: null };
    const gen = evaluate(node, { machine: this, task, scope });
    for (let i = 0; i < 100000; i++) {
      const { value, done } = gen.next();
      if (done) return value;
    }
    throw new TyrtleError('This takes too long to work out.', node.line);
  }

  checkWatchers() {
    if (this.checkedVersion === this.version) return;
    this.checkedVersion = this.version;
    for (const watcher of this.watchers) {
      const value = truthy(this.evaluateNow(watcher.test, watcher.scope));
      const turnedTrue = value && !watcher.last;
      watcher.last = value;
      if (turnedTrue) this.spawn(watcher.body, new Scope(watcher.scope), { urgent: true });
    }
  }

  listen(name, handler) {
    this.handlers.set(name, [...(this.handlers.get(name) ?? []), handler]);
  }

  drop(name, args = []) {
    for (const handler of this.handlers.get(name) ?? []) {
      const scope = new Scope(handler.scope);
      handler.params.forEach((param, i) => scope.define(createCell(param, args[i] ?? null)));
      this.spawn(handler.body, scope, { urgent: true });
    }
  }

  openWindow(title) {
    const existing = this.windows.find((window) => window.title === title);
    if (existing) return Object.assign(existing, { widgets: [] });
    const window = { title, widgets: [] };
    this.windows.push(window);
    return window;
  }

  addWidget(task, widget) {
    const window = task.window ?? this.windows[0] ?? this.openWindow('Tyrtle app');
    if (window.widgets.length >= 200) throw new TyrtleError('This window has too many things in it.', this.line);
    window.widgets.push({ ...widget, id: this.nextId++ });
  }

  widget(id) {
    return this.windows.flatMap((window) => window.widgets).find((widget) => widget.id === id);
  }

  // Reading a label must not use up random numbers, or a rewind would drift from the first run.
  textOf(widget) {
    const { seed } = this;
    try {
      return format(this.evaluateNow(widget.node, widget.scope));
    } catch (error) {
      return `(${error.message})`;
    } finally {
      this.seed = seed;
    }
  }

  click(id) {
    const widget = this.widget(id);
    if (widget?.body) this.spawn(widget.body, new Scope(widget.scope), { urgent: true });
  }

  setInput(id, text) {
    const widget = this.widget(id);
    if (widget?.kind !== 'input') return;
    const numeric = typeof widget.cell.value === 'number' && text.trim() !== '' && !Number.isNaN(Number(text));
    this.write(widget.cell, numeric ? Number(text) : text, widget.line);
    this.checkWatchers();
  }

  keyPress(key) {
    this.drop(`key:${key}`);
    this.drop('key', [key]);
  }

  apply(action) {
    if (action.kind === 'advance') this.advance(action.ms);
    else if (action.kind === 'click') this.click(action.id);
    else if (action.kind === 'input') this.setInput(action.id, action.value);
    else if (action.kind === 'key') this.keyPress(action.key);
  }

  // --- output and helpers ---------------------------------------------

  log(entry) {
    this.output.push(entry);
    if (this.output.length > MAX_OUTPUT) this.output.shift();
  }

  print(text, line) {
    this.log({ kind: 'print', text, line });
  }

  fail(error) {
    const message = error instanceof RangeError ? 'That went too deep or got too big.' : `Something broke inside Tyrtle: ${error.message}`;
    this.error = error instanceof TyrtleError ? error : new TyrtleError(message, this.line);
    this.log({ kind: 'error', text: this.error.message, line: this.error.line });
  }

  effect(name, ...args) {
    if (!this.muted) this.host[name]?.(...args);
  }

  // mulberry32: small seeded generator, so rewinding gives the same "random" numbers.
  random() {
    this.seed = (this.seed + 0x6d2b79f5) >>> 0;
    let t = this.seed;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }

  libraryNamed(name) {
    return Object.hasOwn(LIBRARIES, name) ? LIBRARIES[name] : null;
  }

  lookup(name) {
    return this.globals.find(name)?.value;
  }
}
