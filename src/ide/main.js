import { $, el } from './dom.js';
import { createEditor } from './editor.js';
import { createController, MAX_REWIND } from './controller.js';
import { createFiles } from './files.js';
import { paintPanels } from './panels.js';
import { paintPreview } from './preview.js';
import { paintPad } from './pad.js';
import { playSound, showBsod, closeBsod, wakeAudio } from './effects.js';
import { mountMascot, setMood } from './mascot.js';
import { EXAMPLES } from './examples.js';
import { encodeProgram, decodeProgram } from './share.js';
import { createTutorial, LESSON_FILE } from './tutorial.js';

const icon = (path) => `<svg class="ic" viewBox="0 0 16 16" aria-hidden="true">${path}</svg>`;
const BUTTONS = {
  run: ['Run', '<path d="M4 2.5v11l9-5.5z"/>'],
  stop: ['Stop', '<rect x="3.5" y="3.5" width="9" height="9" rx="1"/>'],
  step: ['Step', '<path d="M3 3v10l7-5z"/><rect x="11" y="3" width="2.4" height="10"/>'],
  back: ['Rewind', '<path d="M8 3v10L1 8zM15 3v10L8 8z"/>'],
};
const KEYS = { ' ': 'space', ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'up', ArrowDown: 'down' };

let toastTimer = 0;
function toast(message) {
  $('toast').textContent = message;
  $('toast').hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => ($('toast').hidden = true), 3500);
}

const files = createFiles({ starter: EXAMPLES['My first game'], onError: toast });
const controller = createController({
  options: () => ({
    files: files.visible,
    host: {
      sound: playSound,
      bsod: showBsod,
      openUrl: (url) => window.open(url, '_blank', 'noopener,noreferrer'),
      store: files.store,
    },
  }),
  render,
});
const editor = createEditor({
  onChange: (source) => {
    files.edit(source);
    controller.stop();
  },
});

// Margin notes: what the run has said about particular lines, plus where the last change happened.
function notesFor(machine) {
  const notes = new Map(machine.notes);
  const change = machine.lastChange;
  if (change && !notes.has(change.line)) notes.set(change.line, `last change to ${change.name}`);
  return notes;
}

// On a narrow screen the app and console are below the code, so bring them into view once per Run.
let wantsResult = false;
function showResult(machine, mode) {
  if (!wantsResult || !machine || mode === 'paused') return;
  const target = machine.windows.length || machine.shapes.length ? $('preview') : machine.output.length ? $('console') : null;
  if (!target) return;
  wantsResult = false;
  if (window.matchMedia('(max-width: 900px)').matches) target.closest('.box').scrollIntoView({ block: 'start', behavior: 'smooth' });
}

function render({ session, machine, mode, run }) {
  paintPanels(machine);
  paintPreview(machine, controller.send, run);
  paintPad(machine, (key) => controller.send({ kind: 'key', key }));
  showResult(machine, mode);
  const running = mode === 'running';
  const showLine = machine && !machine.error && (mode === 'paused' || running);
  editor.mark({ now: showLine ? machine.line : 0, bad: machine?.error?.line ?? 0, notes: machine ? notesFor(machine) : new Map() });
  setMood(machine?.error ? 'oops' : running && machine.status() === 'running' ? 'walking' : running ? 'awake' : mode === 'paused' ? 'awake' : 'sleeping');
  const slider = $('rewind');
  const head = session?.head ?? 0;
  slider.max = head;
  slider.value = machine?.steps ?? 0;
  slider.disabled = !session || head > MAX_REWIND;
  $('steps').textContent = head > MAX_REWIND ? 'too long to rewind' : `step ${machine?.steps ?? 0}`;
  $('back').disabled = !machine || machine.steps === 0 || head > MAX_REWIND;
  $('stop').disabled = mode === 'idle';
}

function showFiles() {
  $('file').replaceChildren(...files.names.map((name) => el('option', { value: name }, name)));
  $('file').value = files.current;
  controller.stop();
  editor.value = files.source;
}

let beforeTutorial = null;
const openLessonFile = (code) => {
  if (files.current !== LESSON_FILE) beforeTutorial = files.current;
  files.put(LESSON_FILE, code);
  showFiles();
};
const tutorial = createTutorial({
  openLesson: openLessonFile,
  readCode: () => editor.value,
  writeCode: openLessonFile,
  closeLesson: () => {
    if (beforeTutorial) files.open(beforeTutorial);
    showFiles();
  },
  run: () => {
    controller.stop();
    wakeAudio();
    controller.run(editor.value);
  },
});

const run = () => {
  wakeAudio();
  wantsResult = true;
  document.activeElement?.blur?.();
  controller.run(editor.value);
};
const step = () => {
  wakeAudio();
  controller.step(editor.value);
};
const back = () => controller.rewind(controller.state().machine.steps - 1);

async function share() {
  const url = `${location.origin}${location.pathname}#code=${await encodeProgram(editor.value)}`;
  try {
    await navigator.clipboard.writeText(url);
    toast('Link copied. Anyone who opens it gets this program.');
  } catch {
    window.prompt('Copy this link', url);
  }
}

// A shared program opens as a new file and waits for Run: it never starts by itself.
async function openShared() {
  const match = /^#code=([A-Za-z0-9_-]+)$/.exec(location.hash);
  if (!match) return;
  history.replaceState(null, '', location.pathname);
  try {
    const code = await decodeProgram(match[1]);
    tutorial.hide();
    // Opening the same link again reuses the file instead of piling up copies.
    const existing = files.named(code);
    if (existing) files.open(existing);
    else files.add('shared', code);
    showFiles();
    toast('Opened a shared program. Read it, then press Run.');
  } catch {
    toast('That share link is broken or incomplete.');
  }
}

for (const [id, [label, path]] of Object.entries(BUTTONS)) {
  $(id).innerHTML = icon(path);
  $(id).append(label);
}
$('run').addEventListener('click', run);
$('stop').addEventListener('click', () => controller.stop());
$('step').addEventListener('click', step);
$('back').addEventListener('click', back);
const scrub = (event) => controller.rewind(Number(event.target.value));
$('rewind').addEventListener('input', (event) => controller.state().session?.head < 50000 && scrub(event));
$('rewind').addEventListener('change', scrub);
$('slot').addEventListener('input', () => paintPanels(controller.state().machine));
$('share').addEventListener('click', share);
$('learn').addEventListener('click', tutorial.toggle);
$('file').addEventListener('change', (event) => {
  tutorial.hide();
  files.open(event.target.value);
  showFiles();
});
$('new').addEventListener('click', () => {
  const name = window.prompt('Name your new program', 'untitled');
  if (name === null) return;
  tutorial.hide();
  files.add(name, '');
  showFiles();
});
$('delete').addEventListener('click', () => {
  if (!window.confirm(`Delete ${files.current}? This cannot be undone.`)) return;
  tutorial.hide();
  files.remove();
  showFiles();
});
$('example').append(...Object.keys(EXAMPLES).map((name) => el('option', { value: name }, name)));
$('example').addEventListener('change', (event) => {
  const name = event.target.value;
  tutorial.hide();
  if (name) files.add(name.toLowerCase().replace(/\s+/g, '-'), EXAMPLES[name]);
  event.target.value = '';
  showFiles();
});

document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape') closeBsod();
  if (event.key === 'Enter' && (event.ctrlKey || event.metaKey)) {
    event.preventDefault();
    return run();
  }
  if (event.key === 'F10') {
    event.preventDefault();
    return step();
  }
  // Keys go to the program only while you are not typing or using a control.
  if (event.ctrlKey || event.metaKey || event.altKey || event.target.closest?.('input, textarea, select, button')) return;
  const { mode } = controller.state();
  if (mode !== 'running' && mode !== 'done') return;
  const key = KEYS[event.key] ?? event.key.toLowerCase();
  if (KEYS[event.key]) event.preventDefault();
  controller.send({ kind: 'key', key });
});
window.addEventListener('hashchange', openShared);

mountMascot();
showFiles();
openShared();
