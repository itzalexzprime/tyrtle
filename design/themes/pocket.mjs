import { editor, console_, variables, memory, appWindow, SHELLS, ICONS } from '../shared.mjs';
import { pixelTurtle } from '../turtles.mjs';

const css = `
:root{--bg:#f4c430;--ink:#1c2a18;--muted:#4a5c36;--lcd:#c3d19c;--line:#8a9c66;--accent:#d93a5c;--radius:10px;--focus:#1c2a18;
--display:'Pixelify Sans',sans-serif;--ui:'Pixelify Sans',sans-serif;--mono:'DM Mono',monospace}
.ide{grid-template-columns:640px 1fr 1fr;grid-template-rows:52px 1fr 190px 96px;grid-template-areas:"top top top" "ed app side" "ed con mem" "pad pad pad";gap:14px;padding:18px 24px}
header{grid-area:top;display:flex;align-items:center;gap:14px}
header strong{font-size:36px;font-weight:600;margin-right:auto}header span{font-size:18px}
header .turtle{width:76px}
.lcd{background:var(--lcd);border:8px solid #2b2b33;border-radius:14px;padding:10px 14px;box-shadow:inset 0 3px 0 rgba(28,42,24,.25);overflow:hidden}
h2{font-size:18px}
.ed{grid-area:ed;padding-left:4px}.appc{grid-area:app;display:flex;flex-direction:column}.side{grid-area:side}.con{grid-area:con}.memc{grid-area:mem}
.t-k{font-weight:500;text-decoration:underline;text-decoration-color:var(--line);text-underline-offset:3px}.t-s,.t-n{color:#3d5526}.t-c{color:#4a5c36}
.code .now{background:var(--ink);color:var(--lcd)}.code .now span,.code .now b{color:var(--lcd)}
.app{border:3px solid var(--ink);margin:6px auto;width:220px;text-align:center;padding-bottom:16px}
.app-title{background:var(--ink);color:var(--lcd);padding:4px;font-size:18px}
.app-label{font-size:40px;margin:12px 0}
.app-btn{background:var(--lcd);border:3px solid var(--ink);box-shadow:4px 4px 0 var(--ink);padding:4px 26px;font-size:18px}
.walk{margin-top:auto;border-bottom:3px solid var(--ink);height:60px;position:relative}
.walk .turtle{position:absolute;bottom:0;left:45%;width:96px}
.walk i{position:absolute;bottom:6px;left:20%;width:6px;height:6px;background:var(--line);box-shadow:24px 0 var(--line),48px 0 var(--line)}
.shell{display:flex;justify-content:space-between;border:3px solid var(--ink);padding:2px 10px;margin-bottom:6px;font-family:var(--mono)}
.shell.top{background:var(--ink);color:var(--lcd)}
.vars{margin-top:14px}
.mem{grid-template-columns:repeat(6,1fr)}.mem span{border:2px solid var(--line)}.mem span.set{background:var(--ink);color:var(--lcd);border-color:var(--ink)}.mem .set small{color:var(--lcd)}
.pad{grid-area:pad;display:flex;justify-content:center;gap:56px}
.pad figure{display:flex;flex-direction:column;align-items:center;gap:4px;font-size:18px}
.pad button{width:60px;height:60px;border-radius:50%;border:3px solid var(--ink);background:#2b2b33;color:#fff;box-shadow:0 6px 0 var(--ink);display:grid;place-items:center}
.pad .run{background:var(--accent)}.pad .ic{width:22px;height:22px}
.sheet{background:#fbe6a1}
.states button{border-radius:999px;border:3px solid var(--ink);background:#2b2b33;color:#fff;box-shadow:0 4px 0 var(--ink)}
.states button.run{background:var(--accent)}
.field{background:var(--lcd);border:3px solid var(--ink);border-radius:8px;font-family:var(--mono)}
.tabs span{border:3px solid var(--ink);border-radius:8px}.tabs .on{background:var(--ink);color:var(--lcd)}
.oops{background:var(--lcd);border:6px solid #2b2b33;border-radius:14px}
`;

const pad = [['Run', 'run', ICONS.run], ['Stop', '', ICONS.stop], ['Step', '', ICONS.step], ['Rewind', '', ICONS.rewind]]
  .map(([label, cls, ic]) => `<figure><button class="${cls}" aria-label="${label}">${ic}</button><figcaption>${label}</figcaption></figure>`).join('');
const shells = SHELLS.map((s) => `<div class="shell ${s.n === 0 ? 'top' : ''}"><span>peek(hp, ${s.n})</span><span>${s.v}</span></div>`).join('');

export default {
  id: '3-pocket-hatchling', name: 'Pocket Hatchling', turtle: pixelTurtle('turtle'), css,
  googleFonts: 'family=Pixelify+Sans:wght@400;500;600&family=DM+Mono:wght@400;500',
  character: 'Playful, tactile, toy-like',
  world: 'A handheld virtual pet, where your program is the pet’s day',
  moment: 'The turtle walks under your app while code runs, sleeps when it stops',
  signature: 'Big round hardware buttons for Run, Stop, Step and Rewind',
  shape: '3px outlines, hard offset shadows, screens with dark bezels, light theme',
  colors: [['Casing', '#f4c430'], ['Screen', '#c3d19c'], ['Pixel ink', '#1c2a18'], ['Bezel', '#2b2b33'], ['Button berry', '#d93a5c'], ['Screen shade', '#8a9c66']],
  fonts: ['Pixelify Sans', 'Pixelify Sans', 'DM Mono'],
  ide: `<main class="ide">
<header>${pixelTurtle('turtle')}<strong>Tyrtle</strong><span>my-first-game.tyr</span></header>
<section class="lcd ed">${editor()}</section>
<section class="lcd appc"><h2>App</h2>${appWindow()}<div class="walk"><i></i>${pixelTurtle('turtle')}</div></section>
<section class="lcd side"><h2>Shells of hp</h2>${shells}${variables()}</section>
<section class="lcd con"><h2>Console</h2>${console_()}</section>
<section class="lcd memc"><h2>Memory</h2>${memory(18)}</section>
<nav class="pad">${pad}</nav></main>`,
};
