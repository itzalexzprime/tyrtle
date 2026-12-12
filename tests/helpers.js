import { Session } from '../src/runtime/session.js';

// Runs a program on a fake clock until it finishes or `ms` of program time has passed.
export function run(source, { ms = 0, maxSteps = 100000, ...options } = {}) {
  const session = new Session(source, { seed: 1, ...options });
  session.drain(maxSteps);
  for (let t = 0; t < ms; t += 100) {
    session.act({ kind: 'advance', ms: 100 });
    session.drain(maxSteps);
  }
  const { machine } = session;
  return { session, machine, out: machine.output.map((entry) => entry.text), error: machine.error };
}
