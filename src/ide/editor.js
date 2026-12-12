import { lex } from '../lang/lexer.js';
import { $, el } from './dom.js';
import { suggest } from './complete.js';

const LINE = 23;

function highlight(source, marks) {
  const tokens = lex(source, { tolerant: true }).filter((token) => token.type !== 'eof');
  const lines = [[]];
  let at = 0;
  const emit = (text, cls) => {
    text.split('\n').forEach((part, i) => {
      if (i > 0) lines.push([]);
      if (part) lines[lines.length - 1].push(cls ? el('span', { class: cls }, part) : part);
    });
  };
  tokens.forEach((token, i) => {
    emit(source.slice(at, token.start));
    const called = token.type === 'name' && tokens[i + 1]?.value === '(';
    emit(source.slice(token.start, token.end), called ? 't-call' : `t-${token.type}`);
    at = token.end;
  });
  emit(source.slice(at));
  return lines.flatMap((parts, i) => {
    const cls = ['line', marks.now === i + 1 ? 'now' : '', marks.bad === i + 1 ? 'bad' : ''].join(' ').trim();
    // Margin notes trail their line, so they never move the text under the cursor.
    const note = marks.notes.get(i + 1);
    return [el('span', { class: cls }, ...parts, parts.length ? '' : ' '), note ? el('span', { class: 'note' }, note) : '', '\n'];
  });
}

export function createEditor({ onChange }) {
  const source = $('source');
  const list = $('suggest');
  let marks = { now: 0, bad: 0, notes: new Map() };
  let options = { from: 0, items: [] };
  let selected = 0;
  let escaped = false;

  // Scrolls only the code box. scrollIntoView would drag the whole page along on a phone.
  function reveal(line) {
    const box = $('editor');
    const bottom = (line + 1) * LINE;
    if (bottom - LINE < box.scrollTop) box.scrollTop = bottom - LINE;
    else if (bottom > box.scrollTop + box.clientHeight - LINE) box.scrollTop = bottom - box.clientHeight + LINE;
  }

  function paint() {
    const lines = source.value.split('\n');
    $('highlight').replaceChildren(...highlight(source.value, marks));
    $('gutter').replaceChildren(...lines.map((_, i) => el('li', { class: marks.now === i + 1 ? 'now' : '' }, String(i + 1))));
  }

  const close = () => {
    list.hidden = true;
    options = { from: 0, items: [] };
  };

  function accept(index) {
    const word = options.items[index];
    if (!word) return;
    source.setSelectionRange(options.from, source.selectionEnd);
    close();
    document.execCommand('insertText', false, word);
    close();
  }

  function paintSuggestions() {
    list.replaceChildren(...options.items.map((item, i) => el('li', {
      role: 'option',
      'aria-selected': String(i === selected),
      onmousedown: (event) => (event.preventDefault(), accept(i)),
    }, item)));
  }

  function offer() {
    options = suggest(source.value, source.selectionStart);
    selected = 0;
    if (!options.items.length) return close();
    const before = source.value.slice(0, options.from).split('\n');
    const probe = el('span', {}, before[before.length - 1]);
    $('highlight').append(probe);
    const width = probe.getBoundingClientRect().width;
    probe.remove();
    list.style.left = `${8 + width}px`;
    list.style.top = `${before.length * LINE}px`;
    list.hidden = false;
    paintSuggestions();
  }

  source.addEventListener('input', () => {
    marks = { now: 0, bad: 0, notes: new Map() };
    paint();
    offer();
    onChange(source.value);
  });
  source.addEventListener('blur', close);
  source.addEventListener('click', close);

  source.addEventListener('keydown', (event) => {
    if (!list.hidden) {
      const move = { ArrowDown: 1, ArrowUp: -1 }[event.key];
      if (move) {
        selected = (selected + move + options.items.length) % options.items.length;
        paintSuggestions();
        return event.preventDefault();
      }
      if (event.key === 'Enter' && !event.ctrlKey) return (event.preventDefault(), accept(selected));
      if (event.key === 'Tab') return (event.preventDefault(), accept(selected));
      if (event.key === 'Escape') return close();
    }
    // Esc, then Tab, leaves the editor, so keyboard users are never trapped.
    if (event.key === 'Escape') escaped = true;
    else if (event.key === 'Tab' && !escaped && !event.shiftKey) {
      event.preventDefault();
      document.execCommand('insertText', false, '  ');
    } else if (event.key === 'Enter' && !event.ctrlKey) {
      event.preventDefault();
      const line = source.value.slice(0, source.selectionStart).split('\n').pop();
      const indent = /^ */.exec(line)[0] + (line.trimEnd().endsWith('{') ? '  ' : '');
      document.execCommand('insertText', false, `\n${indent}`);
    } else {
      escaped = false;
    }
  });

  return {
    get value() {
      return source.value;
    },
    set value(text) {
      source.value = text;
      marks = { now: 0, bad: 0, notes: new Map() };
      close();
      paint();
      $('editor').scrollTo(0, 0);
    },
    mark(next) {
      const same = next.now === marks.now && next.bad === marks.bad
        && JSON.stringify([...next.notes]) === JSON.stringify([...marks.notes]);
      if (same) return;
      const moved = next.now !== marks.now;
      marks = next;
      paint();
      if (moved && next.now) reveal(next.now);
    },
  };
}
