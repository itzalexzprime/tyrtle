#!/usr/bin/env node
// Runs a .tyr file in the terminal. Usage: tyrtle program.tyr [--for seconds]
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { Session } from '../src/runtime/session.js';

const STEPS_PER_SLICE = 20000;

function fail(message) {
  process.stderr.write(`${message}\n`);
  process.exit(1);
}

const args = process.argv.slice(2);
const flag = args.indexOf('--for');
const seconds = flag >= 0 ? Number(args[flag + 1]) : Infinity;
const file = args.find((arg, i) => !arg.startsWith('--') && (flag < 0 || i !== flag + 1));
if (!file || Number.isNaN(seconds)) fail('Usage: tyrtle program.tyr [--for seconds]');
if (!existsSync(file)) fail(`I can't find ${file}.`);

const dataFile = `${file}.data.json`;
const data = existsSync(dataFile) ? JSON.parse(readFileSync(dataFile, 'utf8')) : {};

const host = {
  openUrl: (url) => process.stdout.write(`(would open ${url})\n`),
  bsod: () => process.stdout.write('*** TURTLE BLUE SCREEN *** (just kidding)\n'),
  store: (name, value) => {
    if (value === undefined) delete data[name];
    else data[name] = value;
    writeFileSync(dataFile, JSON.stringify(data, null, 2));
  },
};

const session = new Session(readFileSync(file, 'utf8'), { host, files: data, startedAt: Date.now() });
let printed = 0;
let last = Date.now();
const started = last;

function flush() {
  const { output } = session.machine;
  for (const entry of output.slice(printed)) {
    if (entry.kind === 'error') process.stderr.write(`Oh shell. Line ${entry.line}: ${entry.text}\n`);
    else if (entry.kind === 'print') process.stdout.write(`${entry.text}\n`);
  }
  printed = output.length;
}

function tick() {
  const now = Date.now();
  session.act({ kind: 'advance', ms: now - last });
  last = now;
  // One step at a time, so output is never lost when the console buffer rolls over.
  for (let i = 0; i < STEPS_PER_SLICE && session.machine.step(); i++) {
    if (session.machine.output.length !== printed) {
      flush();
      if (session.machine.output.length >= 400) printed = (session.machine.output.splice(0), 0);
    }
  }
  flush();
  const { machine } = session;
  if (machine.error) process.exit(1);
  const busy = machine.tasks.length > 0 || machine.timers.some((timer) => timer.keepAlive);
  if (!busy || now - started >= seconds * 1000) process.exit(0);
  setTimeout(tick, machine.status() === 'running' ? 0 : Math.min(machine.nextWake() ?? 16, 100));
}

tick();
