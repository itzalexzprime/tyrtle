import { format } from '../runtime/values.js';
import { $, el } from './dom.js';

let consoleKey = '';

const short = (value) => {
  const text = format(value);
  return text.length > 60 ? `${text.slice(0, 57)}...` : text;
};

function consoleEntry(entry) {
  if (entry.kind === 'link') return el('p', {}, el('a', { href: entry.url, target: '_blank', rel: 'noopener noreferrer' }, entry.text));
  if (entry.kind === 'error') return el('p', { class: 'oops' }, `Oh shell. Line ${entry.line}. ${entry.text}`);
  return el('p', {}, entry.text);
}

function paintConsole(machine) {
  const output = machine?.output ?? [];
  const key = `${output.length}|${output[output.length - 1]?.text}|${machine?.steps === 0}`;
  if (key === consoleKey) return;
  consoleKey = key;
  const box = $('console');
  box.replaceChildren(...(output.length ? output.map(consoleEntry) : [el('p', { class: 'hint' }, 'Press Run to see what your program prints.')]));
  box.scrollTop = box.scrollHeight;
}

const cells = (machine) => (machine ? [...machine.globals.cells.values()].filter((cell) => !cell.hidden) : []);

function paintVariables(machine) {
  const rows = cells(machine).map((cell) => {
    const value = cell.kind === 'egg' ? 'egg, not hatched yet' : cell.kind === 'fuzzy' ? `fuzzy ${cell.from}..${cell.to}` : short(cell.value);
    const line = cell.history[cell.history.length - 1]?.line;
    return el('tr', { class: machine.lastChange?.name === cell.name ? 'hot' : '' },
      el('td', {}, cell.name), el('td', {}, value), el('td', {}, line ? `line ${line}` : ''));
  });
  $('variables').replaceChildren(rows.length
    ? el('table', {}, el('tr', {}, el('th', {}, 'Name'), el('th', {}, 'Value'), el('th', {}, 'Changed on')), ...rows)
    : el('p', { class: 'hint' }, 'Variables show up here, for example after let hp = 100.'));
}

function paintShells(machine) {
  const stacks = cells(machine).filter((cell) => cell.shells.length).map((cell) => {
    const newest = cell.shells.slice(-12).reverse();
    return el('div', { class: 'stack' }, el('b', {}, cell.name),
      ...newest.map((value, i) => el('span', { class: 'tag' }, el('strong', {}, short(value)), el('small', {}, `peek(${cell.name}, ${i})`))),
      cell.shells.length > 12 ? el('span', { class: 'hint' }, `and ${cell.shells.length - 12} older`) : null);
  });
  $('shells').replaceChildren(...(stacks.length ? stacks : [el('p', { class: 'hint' }, 'Nothing tucked yet. Write tuck hp to save a copy.')]));
}

function paintMemory(machine) {
  const from = Math.min(1008, Math.max(0, Math.floor(Number($('slot').value) || 0)));
  $('memory').replaceChildren(el('div', { class: 'cells' }, ...Array.from({ length: 16 }, (_, i) => {
    const value = machine?.mem[from + i] ?? 0;
    return el('span', { class: value !== 0 ? 'set' : '', title: short(value) }, el('small', {}, String(from + i)), short(value));
  })));
}

export function paintPanels(machine) {
  paintConsole(machine);
  paintVariables(machine);
  paintShells(machine);
  paintMemory(machine);
}
