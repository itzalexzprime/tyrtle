// On-screen keys for phones: one button for each key the running program listens to.
import { $, el } from './dom.js';

const ORDER = ['left', 'up', 'down', 'right', 'space'];
const FACES = { left: '←', up: '↑', down: '↓', right: '→', space: 'Space' };
const REPEAT_AFTER = 250;
const REPEAT_EVERY = 90;

export function padKeys(handlerNames) {
  const named = handlerNames.filter((name) => name.startsWith('key:')).map((name) => name.slice(4));
  // `on "key" (k)` listens to everything, so offer the usual set.
  const keys = [...new Set(handlerNames.includes('key') ? [...ORDER, ...named] : named)];
  const rank = (key) => (ORDER.includes(key) ? ORDER.indexOf(key) : ORDER.length);
  return keys.sort((a, b) => rank(a) - rank(b) || a.localeCompare(b));
}

let shown = '';
let timer = 0;
const release = () => clearTimeout(timer);

function button(key, press) {
  // Holding a button repeats it, like holding a real key.
  const hold = (delay) => {
    timer = setTimeout(() => {
      press(key);
      hold(REPEAT_EVERY);
    }, delay);
  };
  return el('button', {
    'aria-label': key,
    class: key === 'space' ? 'wide-key' : '',
    onpointerdown: (event) => {
      event.preventDefault();
      release();
      press(key);
      hold(REPEAT_AFTER);
    },
    // A click with no pointer behind it came from a keyboard or a screen reader.
    onclick: (event) => event.detail === 0 && press(key),
    oncontextmenu: (event) => event.preventDefault(),
  }, FACES[key] ?? key);
}

export function paintPad(machine, press) {
  const keys = machine ? padKeys([...machine.handlers.keys()]) : [];
  if (keys.join() === shown) return;
  shown = keys.join();
  release();
  $('pad').replaceChildren(...keys.map((key) => button(key, press)));
}

for (const type of ['pointerup', 'pointercancel', 'blur']) globalThis.addEventListener?.(type, release);
