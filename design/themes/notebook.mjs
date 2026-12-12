import { editor, controls, console_, variables, memory, appWindow, SHELLS } from '../shared.mjs';
import { sketchTurtle } from '../turtles.mjs';

const css = `
:root{--bg:#c9d0c6;--paper:#eef3e8;--ink:#1f2f5c;--muted:#5f6c7e;--line:#b4c6c0;--accent:#ff6a2b;--radius:2px;--focus:#ff6a2b;
--display:'Literata',serif;--ui:'Literata',serif;--mono:'Courier Prime',monospace}
.ide{grid-template-columns:1fr 1fr;grid-template-rows:64px 1fr;gap:0;padding:20px 32px 24px;grid-template-areas:"top top" "left right"}
header{grid-area:top;display:flex;align-items:center;gap:16px;padding-bottom:12px}
header .turtle{width:72px}header strong{font-size:28px;font-weight:600}header em{font-style:normal;color:var(--muted);margin-right:auto}
.page{background-color:var(--paper);background-image:linear-gradient(var(--line) 1px,transparent 1px),linear-gradient(90deg,var(--line) 1px,transparent 1px);background-size:23px 23px;padding:22px 32px;box-shadow:0 2px 6px rgba(31,47,92,.18)}
.left{grid-area:left;border-radius:8px 0 0 8px;border-right:1px solid #8fa39d;padding-left:40px}
.right{grid-area:right;border-radius:0 8px 8px 0;display:grid;grid-template-columns:1fr 1fr;grid-template-rows:264px 186px 1fr;gap:23px;align-content:start}
.right>section{background:var(--paper);padding:10px 14px;border:1.5px solid var(--ink);border-radius:2px}
.wide{grid-column:1/-1}
.controls button,.states button{background:var(--paper);border:1.5px solid var(--ink);border-radius:2px}
.controls button.run,.states button.run{background:var(--accent);border-color:var(--ink);color:#141d3a;font-weight:600}
.code{font-size:15px}.t-k{font-weight:700}.t-f{color:#9a3d0c}.t-s{color:#1d6b4f}.t-n{color:#9a3d0c}.t-c{color:var(--muted);font-style:normal}
.code .now{background:rgba(255,106,43,.28)}.code .now b{color:var(--ink);font-weight:700}
.feet{position:absolute;left:-24px;width:18px;fill:var(--accent)}
.note{position:absolute;right:0;font-family:'Caveat',cursive;font-size:20px;color:#c2410c;white-space:nowrap}
.app{border:1.5px solid var(--ink);width:220px;margin:4px auto;text-align:center;padding-bottom:18px;background:#fff}
.app-title{border-bottom:1.5px solid var(--ink);padding:6px;font-weight:600}
.app-label{font-size:34px;margin:14px 0 10px}
.app-btn{background:var(--paper);border:1.5px solid var(--ink);padding:8px 28px}
.specimens{display:flex;gap:10px;margin-top:6px}
.tag{flex:1;border:1.5px solid var(--ink);border-radius:2px 14px 14px 2px;padding:8px 10px;background:#fff}
.tag:first-child{background:var(--accent)}
.tag b{display:block;font-size:30px;font-weight:600}.tag small{font-family:var(--mono);font-size:12px}
.vars .hot td{background:rgba(255,106,43,.28)}
.mem{gap:0}.mem span{border:1px solid var(--line);background:#fff}.mem span.set{background:var(--accent);color:#141d3a}.mem .set small{color:#141d3a}
.sheet{background:var(--paper)}
.field{background:#fff;border:0;border-bottom:2px solid var(--ink)}
.tabs span{border:1.5px solid var(--ink);border-bottom:0;border-radius:8px 8px 0 0}.tabs .on{background:var(--ink);color:var(--paper)}
.oops{border:1.5px dashed var(--ink);background:#fff}
`;

const foot = '<svg class="feet" viewBox="0 0 16 16"><ellipse cx="8" cy="10" rx="4" ry="5"/><circle cx="3" cy="3" r="1.6"/><circle cx="8" cy="2" r="1.6"/><circle cx="13" cy="3" r="1.6"/></svg>';
const NOTES = { 7: 'three shells saved', 15: 'false! hp rolled back', 19: 'last change to hp' };
const gutter = (n) => (n === 25 ? foot : '') + (NOTES[n] ? `<span class="note">${NOTES[n]}</span>` : '');
const tags = SHELLS.map((s) => `<div class="tag"><b>${s.v}</b><small>peek(hp, ${s.n})</small></div>`).join('');

export default {
  id: '2-field-notes', name: 'Field Notes', turtle: sketchTurtle(), css,
  googleFonts: 'family=Literata:opsz,wght@7..72,400;7..72,600&family=Courier+Prime:wght@400;700&family=Caveat:wght@500',
  character: 'Curious, careful, handwritten',
  world: 'A naturalist’s waterproof notebook from a turtle survey',
  moment: 'Margin notes explain what your program did, next to the line that did it',
  signature: 'Orange survey-tape marker and a turtle footprint on the running line',
  shape: 'Square ruled boxes, 23px graph grid, two-page spread, light theme',
  colors: [['Wet paper', '#eef3e8'], ['Desk', '#c9d0c6'], ['Blue ink', '#1f2f5c'], ['Survey orange', '#ff6a2b'], ['Grid', '#b4c6c0'], ['Moss', '#1d6b4f']],
  fonts: ['Literata', 'Literata', 'Courier Prime'],
  ide: `<main class="ide">
<header>${sketchTurtle()}<strong>Tyrtle</strong><em>my-first-game.tyr</em>${controls()}</header>
<div class="page left">${editor(gutter)}</div>
<div class="page right">
<section><h2>App</h2>${appWindow()}</section>
<section><h2>Console</h2>${console_()}</section>
<section class="wide"><h2>Variables</h2>${variables()}</section>
<section class="wide"><h2>Shells of hp, newest first</h2><div class="specimens">${tags}</div><h2 style="margin-top:14px">Memory</h2>${memory(16)}</section>
</div></main>`,
};
