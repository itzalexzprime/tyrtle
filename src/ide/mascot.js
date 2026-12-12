import { $ } from './dom.js';

// The field-notebook turtle: an ink sketch that walks, sleeps and hides when something breaks.
const SKETCH = `<svg viewBox="0 0 132 80" role="img" aria-label="Tyrtle the turtle">
<g fill="none" stroke="#1f2f5c" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
<g class="legs"><path d="M28 59l-7 12h11l6-10M76 61l4 11h11l-6-13M16 54L4 60l15 1"/></g>
<g class="head"><path fill="#eef3e8" d="M95 50c2-13 20-15 22-3 1 9-11 12-21 8"/>
<circle class="eye-open" cx="109" cy="45" r="1.6" fill="#1f2f5c"/><path class="eye-shut" d="M106 45q3 3 6 0"/></g>
<path fill="#eef3e8" d="M16 54C18 26 38 12 56 13s38 16 40 41c-26 6-54 6-80 0z"/>
<path d="M18 53c26 9 52 9 76 0M42 19l-8 16 10 15h24l10-15-8-16zM34 35L20 41M78 35l14 7M44 50l-5 8M68 50l5 8"/>
</g></svg><span class="zzz">z z</span>`;

export function mountMascot() {
  $('mascot').innerHTML = SKETCH;
}

export function setMood(mood) {
  const node = $('mascot');
  const next = `mascot ${mood}`;
  if (node.className !== next) node.className = next;
}
