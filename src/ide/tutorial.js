// The lesson card above the panels. Lessons are edited in their own file, so your programs stay as they are.
import { $, el } from './dom.js';
import { LESSONS, grade } from './lessons.js';

const KEY = 'tyrtle.tutorial';
export const LESSON_FILE = 'tutorial.tyr';

function load() {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY));
    return { lesson: 0, done: [], drafts: {}, ...saved };
  } catch {
    return { lesson: 0, done: [], drafts: {} };
  }
}

// Text in `backticks` becomes a code element.
const rich = (text) => text.split('`').map((part, i) => (i % 2 ? el('code', {}, part) : part));

export function createTutorial({ openLesson, readCode, writeCode, closeLesson, run }) {
  let state = load();
  let message = null;

  const save = (changes) => {
    state = { ...state, ...changes };
    try {
      localStorage.setItem(KEY, JSON.stringify(state));
    } catch {
      // Progress just will not be remembered; the lessons still work.
    }
  };

  const keepDraft = () => save({ drafts: { ...state.drafts, [state.lesson]: readCode() } });
  const isOpen = () => !$('tutorial').hidden;

  function paint() {
    const index = Math.min(state.lesson, LESSONS.length - 1);
    const lesson = LESSONS[index];
    const last = index === LESSONS.length - 1;
    $('tutorial').replaceChildren(
      el('div', { class: 'lesson-head' },
        el('h2', {}, `${index + 1}. ${lesson.title}`),
        el('select', { 'aria-label': 'Choose a lesson', onchange: (event) => go(Number(event.target.value)) },
          ...LESSONS.map((item, i) => el('option', { value: i, selected: i === index },
            `${state.done.includes(i) ? '✓ ' : ''}${i + 1} of ${LESSONS.length}`))),
        el('button', { onclick: close }, 'Close')),
      ...lesson.text.map((paragraph) => el('p', {}, ...rich(paragraph))),
      el('p', { class: 'task' }, ...rich(lesson.task)),
      el('div', { class: 'lesson-actions' },
        el('button', { disabled: index === 0, onclick: () => go(index - 1) }, 'Back'),
        el('button', { class: 'run', onclick: check }, 'Check'),
        el('button', { onclick: () => fill(lesson.solution) }, 'Show answer'),
        el('button', { onclick: () => fill(lesson.code) }, 'Start over'),
        el('button', { disabled: last, onclick: () => go(index + 1) }, 'Next')),
      el('p', { class: message?.ok ? 'verdict ok' : 'verdict', role: 'status' }, message?.text ?? ''),
    );
  }

  function fill(code) {
    writeCode(code);
    message = null;
    paint();
  }

  function check() {
    const code = readCode();
    const result = grade(LESSONS[state.lesson], code);
    const done = result.ok ? [...new Set([...state.done, state.lesson])] : state.done;
    save({ done, drafts: { ...state.drafts, [state.lesson]: code } });
    const finished = result.ok && done.length === LESSONS.length;
    message = { ok: result.ok, text: finished ? 'You did it. That was the last one: you know Tyrtle now.' : result.message };
    run();
    paint();
  }

  function show() {
    const lesson = LESSONS[state.lesson] ?? LESSONS[0];
    openLesson(state.drafts[state.lesson] ?? lesson.code);
    paint();
    $('tutorial').scrollIntoView({ block: 'nearest' });
  }

  function go(index) {
    keepDraft();
    message = null;
    save({ lesson: index });
    show();
  }

  function open() {
    if (isOpen()) return;
    $('tutorial').hidden = false;
    document.body.classList.add('learning');
    show();
  }

  function hide() {
    $('tutorial').hidden = true;
    document.body.classList.remove('learning');
  }

  function close() {
    keepDraft();
    hide();
    closeLesson();
  }

  return { open, close, hide, isOpen, toggle: () => (isOpen() ? close() : open()) };
}
