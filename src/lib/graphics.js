// draw (turtle graphics), gui canvas shapes and sound. Shapes are plain data; the IDE paints them.
import { TyrtleError } from '../lang/errors.js';
import { library } from './check.js';

const MAX_SHAPES = 5000;
const INK = '#1f2f5c';

export function addShape(machine, shape, line) {
  if (machine.shapes.length >= MAX_SHAPES) throw new TyrtleError('The canvas is full. Call gui.clear() now and then.', line);
  machine.shapes.push(shape);
  return null;
}

function move({ machine, line }, distance) {
  const { pen } = machine;
  const radians = (pen.angle * Math.PI) / 180;
  const x = pen.x + distance * Math.cos(radians);
  const y = pen.y + distance * Math.sin(radians);
  if (pen.down) addShape(machine, { kind: 'line', x: pen.x, y: pen.y, x2: x, y2: y, color: pen.color, width: pen.width, turtle: true }, line);
  machine.pen = { ...pen, x, y };
  return null;
}

const setPen = (machine, changes) => {
  machine.pen = { ...machine.pen, ...changes };
  return null;
};

// draw uses the middle of the canvas as 0,0 and starts facing up.
const draw = library('draw', {
  forward: ['n', (call) => move(call, call.args[0])],
  back: ['n', (call) => move(call, -call.args[0])],
  right: ['n', ({ machine, args: [deg] }) => setPen(machine, { angle: machine.pen.angle + deg })],
  left: ['n', ({ machine, args: [deg] }) => setPen(machine, { angle: machine.pen.angle - deg })],
  up: ['', ({ machine }) => setPen(machine, { down: false })],
  down: ['', ({ machine }) => setPen(machine, { down: true })],
  color: ['s', ({ machine, args: [color] }) => setPen(machine, { color })],
  width: ['n', ({ machine, args: [width] }) => setPen(machine, { width })],
  goto: ['nn', ({ machine, args: [x, y] }) => setPen(machine, { x, y })],
  circle: ['n', ({ machine, args: [r], line }) =>
    addShape(machine, { kind: 'circle', x: machine.pen.x, y: machine.pen.y, r, color: machine.pen.color, turtle: true }, line)],
  clear: ['', ({ machine }) => {
    machine.shapes = machine.shapes.filter((shape) => !shape.turtle);
    return setPen(machine, { x: 0, y: 0, angle: -90 });
  }],
});

// gui coordinates start at the top left corner of the canvas.
const gui = library('gui', {
  box: ['nnnns?', ({ machine, args: [x, y, w, h, color = INK], line }) => addShape(machine, { kind: 'box', x, y, w, h, color }, line)],
  circle: ['nnns?', ({ machine, args: [x, y, r, color = INK], line }) => addShape(machine, { kind: 'circle', x, y, r, color }, line)],
  line: ['nnnns?', ({ machine, args: [x, y, x2, y2, color = INK], line }) =>
    addShape(machine, { kind: 'line', x, y, x2, y2, color, width: 2 }, line)],
  text: ['annns?', ({ machine, args: [value, x, y, size, color = INK], line }) =>
    addShape(machine, { kind: 'text', text: String(value), x, y, size, color }, line)],
  clear: ['', ({ machine }) => {
    machine.shapes = [];
    return null;
  }],
});

const NOTES = { C: -9, D: -7, E: -5, F: -4, G: -2, A: 0, B: 2 };

function frequency(note, line) {
  const match = /^([A-G])(#|b)?([0-8])$/.exec(note);
  if (!match) throw new TyrtleError(`"${note}" is not a note. Try C4 or F#5.`, line);
  const [, letter, accidental, octave] = match;
  const semitones = NOTES[letter] + (accidental === '#' ? 1 : accidental === 'b' ? -1 : 0) + (Number(octave) - 4) * 12;
  return 440 * 2 ** (semitones / 12);
}

const play = (machine, freq, ms, wave) => {
  machine.effect('sound', { freq, ms: Math.min(ms, 5000), wave });
  return null;
};

const sound = library('sound', {
  beep: ['n?n?', ({ machine, args: [freq = 660, ms = 150] }) => play(machine, freq, ms, 'square')],
  note: ['sn?', ({ machine, args: [note, ms = 300], line }) => play(machine, frequency(note, line), ms, 'triangle')],
});

export const GRAPHICS = { draw, gui, sound };
