// Sound and the fake blue screen: the only things here that cannot be rewound.
import { TURTLE_ART } from '../runtime/jokes.js';
import { $, el } from './dom.js';

let audio = null;
let stopFan = () => {};

// Browsers only allow sound after a click, so this is called from the Run button.
export function wakeAudio() {
  audio ??= window.AudioContext ? new AudioContext() : null;
  audio?.resume();
}

export function playSound({ freq, ms, wave }) {
  if (!audio) return;
  const oscillator = audio.createOscillator();
  const gain = audio.createGain();
  const end = audio.currentTime + ms / 1000;
  oscillator.type = wave;
  oscillator.frequency.value = freq;
  gain.gain.setValueAtTime(0.06, audio.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.001, end);
  oscillator.connect(gain).connect(audio.destination);
  oscillator.start();
  oscillator.stop(end);
}

function startFan() {
  if (!audio) return () => {};
  const noise = audio.createBuffer(1, audio.sampleRate * 2, audio.sampleRate);
  const data = noise.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  const wind = audio.createBufferSource();
  Object.assign(wind, { buffer: noise, loop: true });
  const filter = audio.createBiquadFilter();
  filter.type = 'bandpass';
  const motor = audio.createOscillator();
  motor.type = 'triangle';
  const gain = audio.createGain();
  const now = audio.currentTime;
  filter.frequency.setValueAtTime(200, now);
  filter.frequency.exponentialRampToValueAtTime(2400, now + 12);
  motor.frequency.setValueAtTime(45, now);
  motor.frequency.exponentialRampToValueAtTime(420, now + 12);
  gain.gain.setValueAtTime(0.02, now);
  gain.gain.linearRampToValueAtTime(0.09, now + 8);
  wind.connect(filter).connect(gain);
  motor.connect(gain);
  gain.connect(audio.destination);
  wind.start();
  motor.start();
  return () => {
    wind.stop();
    motor.stop();
    gain.disconnect();
  };
}

export function closeBsod() {
  const screen = $('bsod');
  if (screen.hidden) return;
  screen.hidden = true;
  stopFan();
  stopFan = () => {};
}

export function showBsod() {
  const screen = $('bsod');
  if (!screen.hidden) return;
  screen.replaceChildren(
    el('pre', {}, TURTLE_ART),
    el('h2', {}, 'TURTLE_IN_SHELL_EXCEPTION'),
    el('p', {}, 'Your turtle has stopped walking and is hiding in its shell. Collecting lettuce: 99%'),
    el('p', {}, 'Just kidding. Nothing is broken and your files are safe. Press Esc, click or tap to go back.'),
  );
  screen.hidden = false;
  screen.focus();
  wakeAudio();
  stopFan = startFan();
}

$('bsod').addEventListener('click', closeBsod);
