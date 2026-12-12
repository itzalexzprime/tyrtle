import { parse } from '../lang/parser.js';
import { Machine } from './machine.js';

// One run of a program plus the log of everything that happened to it, which is what makes rewind work.
export class Session {
  constructor(source, options = {}) {
    this.options = { seed: Date.now() >>> 0, ...options };
    this.actions = [];
    this.parseError = null;
    try {
      this.program = parse(source);
    } catch (error) {
      this.parseError = error;
      this.program = [];
    }
    this.machine = this.create();
  }

  create() {
    const machine = new Machine(this.program, this.options);
    if (this.parseError) machine.fail(this.parseError);
    return machine;
  }

  // The furthest step reached, so a rewind can be scrubbed forward again.
  get head() {
    return this.future?.head ?? this.machine.steps;
  }

  // Call before running on from a rewound spot: from here the old future is gone.
  forget() {
    this.future = null;
  }

  act(action) {
    this.forget();
    const last = this.actions[this.actions.length - 1];
    const at = this.machine.steps;
    if (action.kind === 'advance' && last?.kind === 'advance' && last.at === at) {
      this.actions[this.actions.length - 1] = { ...last, ms: last.ms + action.ms };
    } else {
      this.actions.push({ ...action, at });
    }
    this.machine.apply(action);
  }

  drain(maxSteps) {
    let count = 0;
    while (count < maxSteps && this.machine.step()) count++;
    return count;
  }

  rewindTo(step) {
    const future = this.future ?? { actions: this.actions, head: this.machine.steps };
    const target = Math.max(0, Math.min(step, future.head));
    const actions = future.actions.filter((action) => action.at <= target);
    const machine = this.create();
    machine.muted = true;
    let index = 0;
    for (;;) {
      while (index < actions.length && actions[index].at <= machine.steps) machine.apply(actions[index++]);
      if (machine.steps >= target || !machine.step()) break;
    }
    machine.muted = false;
    this.actions = actions;
    this.future = future;
    this.machine = machine;
  }
}
