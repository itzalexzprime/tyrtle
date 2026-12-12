import { TyrtleError } from '../lang/errors.js';
import { Scope, createCell, cellMark } from './scope.js';
import { runBlock } from './exec.js';
import { evaluate } from './eval.js';
import { format, truthy } from './values.js';
import { LIBRARIES } from '../lib/index.js';

const MEMORY_SIZE = 1024;
const MAX_TASKS = 500;
const MAX_TIMERS = 500;
const MAX_WATCHERS = 200;
const MAX_WINDOWS = 20;
const MAX_JOURNAL = 200000;
const MAX_LOOK_STEPS = 10000;
const MAX_STORED = 1000000;
const MAX_OUTPUT = 500;
const MAX_HISTORY = 8;
const URGENT_STEPS = 1000;

// Runs one program. Time and randomness are inputs, so the same inputs always replay the same run.
export class Machine {
  constructor(program, { seed = 1, host = {}, files = {}, startedAt = 0 } = {}) {
    Object.assign(this, { host, startedAt, muted: false, seed: seed >>> 0 });
    Object.assign(this, { now: 0, steps: 0, version: 0, line: 0, nextId: 1, undo: null, error: null, lastChange: null, reading: null });
    this.stored = new Map();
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

  // Remembers how to take something back if the surrounding careful block fails.
  journal(revert) {
    if (!this.undo) return;
    if (this.undo.length >= MAX_JOURNAL) throw new TyrtleError('This careful block changed too much to keep track of.', this.line);
    this.undo.push(revert);
  }

  // Labels and conditions may look at the program but never change it.
  allow(cell = null) {
    if (this.reading === null || (cell && cell.born > this.reading)) return;
    throw new TyrtleError("Labels and conditions can't change things, only look at them.", this.line);
  }

  busy() {
    return this.tasks.some((task) => task.atomic > 0);
  }

  spawn(body, scope, { urgent = false, onDone } = {}) {
    this.allow();
    if (this.tasks.length >= MAX_TASKS) throw new TyrtleError('Too many turtles are running at once.', this.line);
    const task = { wakeAt: 0, frame: false, urgent: urgent ? URGENT_STEPS : 0, crawl: 0, atomic: 0, depth: 0, window: null, journal: null, onDone };
    task.gen = runBlock(body, { machine: this, task, scope });
    this.tasks = [...this.tasks, task];
    this.journal(() => (this.tasks = this.tasks.filter((other) => other !== task)));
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
      this.undo = task.journal;
      const { value, done } = task.gen.next();
      this.undo = null;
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
    } finally {
      this.undo = null;
    }
    return true;
  }

  advance(ms) {
    if (this.error) return;
    const target = this.now + ms;
    try {
      for (;;) {
        let due = null;
        for (const timer of this.timers) if (timer.next <= target && (!due || timer.next < due.next)) due = timer;
        if (!due) break;
        this.now = due.next;
        due.next += due.every;
        due.fire();
      }
      this.now = target;
      this.tasks.forEach((task) => (task.frame = false));
      if (this.watchers.some((watcher) => watcher.timed)) this.checkedVersion = -1;
      if (!this.busy()) this.checkWatchers();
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
    this.addTimer(timer);
  }

  addTimer(timer) {
    this.allow();
    if (this.timers.length >= MAX_TIMERS) throw new TyrtleError('Too many timers: "every" and "fades" keep adding more.', this.line);
    this.timers.push(timer);
    this.journal(() => (this.timers = this.timers.filter((other) => other !== timer)));
  }

  fade(cell, amount, every, line) {
    if (every < 10) throw new TyrtleError('"every" needs at least 10ms.', line);
    const timer = { every, next: this.now + every, keepAlive: false };
    timer.fire = () => {
      if (typeof cell.value === 'number' && cell.value > 0) this.write(cell, Math.max(0, cell.value - amount), line);
    };
    this.addTimer(timer);
  }

  nextWake() {
    const times = [...this.timers.map((timer) => timer.next), ...this.tasks.map((task) => (task.frame ? this.now + 16 : task.wakeAt))];
    return times.length ? Math.max(0, Math.min(...times) - this.now) : null;
  }

  status() {
    if (this.error) return 'error';
    if (this.pick()) return 'running';
    if (this.tasks.length || this.timers.some((timer) => timer.keepAlive)) return 'waiting';
    const listening = this.windows.length > 0 || this.watchers.some((watcher) => watcher.timed) || [...this.handlers.keys()].some((name) => name.startsWith('key'));
    return listening ? 'waiting' : 'done';
  }

  // --- state changes --------------------------------------------------

  write(cell, value, line, extra = {}) {
    this.allow(cell);
    const before = { value: cell.value, history: cell.history, kind: cell.kind };
    this.journal(() => Object.assign(cell, before));
    Object.assign(cell, extra, { value, history: [...cell.history, { line, value }].slice(-MAX_HISTORY) });
    this.lastChange = { name: cell.name, line };
    this.version++;
  }

  setShells(cell, shells) {
    this.allow(cell);
    const before = cell.shells;
    this.journal(() => (cell.shells = before));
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
    this.allow();
    this.journal(() => (this.mem[slot] = before));
    this.mem[slot] = value;
    this.version++;
  }

  // --- events ----------------------------------------------------------

  startCooldown(fn) {
    if (this.reading !== null) return;
    const before = fn.lastRun;
    this.journal(() => (fn.lastRun = before));
    fn.lastRun = this.now;
  }

  store(name, value) {
    this.allow();
    if (value !== undefined) {
      this.stored.set(name, name.length + JSON.stringify(value, (_, v) => (v?.type ? null : v)).length);
      const total = [...this.stored.values()].reduce((sum, size) => sum + size, 0);
      if (total > MAX_STORED) throw new TyrtleError('Storage is full: a program can keep about 1 MB.', this.line);
      this.files.set(name, value);
    } else {
      this.stored.delete(name);
      this.files.delete(name);
    }
    this.effect('store', name, value);
  }

  watch(watcher) {
    this.allow();
    if (this.watchers.length >= MAX_WATCHERS) throw new TyrtleError('Too many "when" blocks: put them outside loops.', this.line);
    // A condition about the clock has to be looked at again even when nothing else changed.
    const added = { ...watcher, last: false, timed: JSON.stringify(watcher.test).includes('"name":"time"') };
    this.watchers.push(added);
    this.journal(() => (this.watchers = this.watchers.filter((other) => other !== added)));
    this.version++;
  }

  // Works out an expression right away, for `when` conditions and widget labels, without changing anything.
  evaluateNow(node, scope) {
    const before = { seed: this.seed, version: this.version, lastChange: this.lastChange, reading: this.reading, undo: this.undo };
    const task = { depth: 0, atomic: 1, crawl: 0, window: null, journal: null };
    Object.assign(this, { reading: cellMark(), undo: null });
    try {
      const gen = evaluate(node, { machine: this, task, scope });
      for (let i = 0; i < MAX_LOOK_STEPS; i++) {
        const { value, done } = gen.next();
        if (done) return value;
      }
      throw new TyrtleError('This condition or label takes too long to work out.', node.line);
    } finally {
      Object.assign(this, before);
    }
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
    this.allow();
    const before = this.handlers.get(name) ?? [];
    this.handlers.set(name, [...before, handler]);
    this.journal(() => this.handlers.set(name, before));
  }

  drop(name, args = []) {
    this.allow();
    for (const handler of this.handlers.get(name) ?? []) {
      const scope = new Scope(handler.scope);
      handler.params.forEach((param, i) => scope.define(createCell(param, args[i] ?? null)));
      this.spawn(handler.body, scope, { urgent: true });
    }
  }

  openWindow(title) {
    const existing = this.windows.find((window) => window.title === title);
    if (existing) return Object.assign(existing, { widgets: [] });
    this.allow();
    if (this.windows.length >= MAX_WINDOWS) throw new TyrtleError('Too many windows.', this.line);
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

  textOf(widget) {
    try {
      return format(this.evaluateNow(widget.node, widget.scope));
    } catch (error) {
      return `(${error.message})`;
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
    this.write(widget.cell, numeric ? Number(text) : text, widget.line, { kind: 'plain' });
    if (!this.busy()) this.checkWatchers();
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
    if (entry.kind !== 'error') this.allow();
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
    this.allow();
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
