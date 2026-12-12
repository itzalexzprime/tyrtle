// Drives a Session from the browser: run, stop, step, rewind.
import { Session } from '../runtime/session.js';

const SLICE_MS = 8;
const MAX_STEPS_PER_FRAME = 20000;
export const MAX_REWIND = 2000000;

export function createController({ options, render }) {
  let session = null;
  let mode = 'idle';
  let frame = 0;
  let last = 0;
  let run = 0;

  const state = () => ({ session, machine: session?.machine ?? null, mode, run });
  const draw = () => render(state());
  const halt = () => cancelAnimationFrame(frame);
  const ended = () => ['done', 'error'].includes(session.machine.status());

  function tick(now) {
    const elapsed = Math.min(500, Math.max(0, now - last));
    last = now;
    session.act({ kind: 'advance', ms: Math.round(elapsed) });
    const { machine } = session;
    const deadline = performance.now() + SLICE_MS;
    for (let i = 0; i < MAX_STEPS_PER_FRAME && machine.step(); i++) {
      if (performance.now() > deadline) break;
    }
    if (ended()) mode = 'done';
    // Ask for the next frame first, so a drawing problem can never silently stop the program.
    if (mode === 'running') frame = requestAnimationFrame(tick);
    draw();
  }

  function load(source) {
    halt();
    session = new Session(source, { ...options(), startedAt: Date.now() });
    run++;
  }

  function go() {
    mode = ended() ? 'done' : 'running';
    session.forget();
    draw();
    if (mode !== 'running') return;
    last = performance.now();
    frame = requestAnimationFrame(tick);
  }

  return {
    state,
    // Run restarts from the top; after Step or Rewind it carries on from where you are.
    run(source) {
      if (mode !== 'paused') load(source);
      go();
    },
    stop() {
      halt();
      session = null;
      mode = 'idle';
      draw();
    },
    step(source) {
      halt();
      if (!session || mode === 'done') load(source);
      mode = 'paused';
      session.forget();
      const { machine } = session;
      if (!machine.step()) {
        const wait = machine.nextWake();
        if (wait !== null) session.act({ kind: 'advance', ms: Math.max(16, wait) });
        session.machine.step();
      }
      if (ended()) mode = 'done';
      draw();
    },
    rewind(step) {
      if (!session || session.head > MAX_REWIND) return;
      halt();
      mode = 'paused';
      session.rewindTo(step);
      run++;
      draw();
    },
    send(action) {
      if (!session || session.machine.error) return;
      session.act(action);
      if (mode === 'done' && !ended()) go();
      else draw();
    },
  };
}
