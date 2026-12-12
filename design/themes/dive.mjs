import { editor, controls, console_, variables, memory, appWindow, SHELLS } from '../shared.mjs';
import { diverTurtle } from '../turtles.mjs';

const css = `
:root{--bg:#0e3a57;--deep:#092c44;--ink:#e6f4f8;--muted:#8fb6c8;--line:#1f5578;--accent:#ffcf33;--radius:6px;--focus:#e6f4f8;
--display:'Barlow Semi Condensed',sans-serif;--ui:'Barlow Semi Condensed',sans-serif;--mono:'IBM Plex Mono',monospace}
body{font-size:15px}
.ide{grid-template-columns:232px 1fr 420px;grid-template-rows:52px 1fr 204px 168px;grid-template-areas:"top top top" "gauge ed app" "gauge ed con" "dive dive dive";gap:2px;padding:0;background:var(--line)}
.ide>*{background:var(--bg);padding:12px 20px}
header{grid-area:top;display:flex;align-items:center;gap:14px}
.ide>header{padding:0 20px;background:var(--deep)}
header .turtle{width:60px}header strong{font-size:28px;font-weight:700;margin-right:auto}
.controls button,.states button{background:transparent;border:2px solid var(--muted);border-radius:999px}
.controls button.run,.states button.run{background:var(--accent);border-color:var(--accent);color:#092c44;font-weight:700}
h2{color:var(--muted);font-weight:500}
.gauge{grid-area:gauge}.ed{grid-area:ed}.ide>.ed{background:var(--deep);padding:14px 8px}
.appc{grid-area:app}.con{grid-area:con}.divec{grid-area:dive}
.reading{margin-bottom:18px}.reading b{display:block;font-size:64px;line-height:1;font-weight:600;color:var(--accent);font-variant-numeric:tabular-nums}
.shell{display:flex;justify-content:space-between;border-top:1px solid var(--line);padding:5px 0;font-family:var(--mono);font-size:13px}
.vars{font-size:13px;margin:18px 0}.vars td,.vars th{padding-right:4px}.vars .hot td{color:var(--accent)}
.mem{grid-template-columns:repeat(4,1fr)}.mem span{background:var(--deep)}.mem span.set{background:var(--accent);color:#092c44}.mem .set small{color:#092c44}
.t-k{color:#7fe0c8}.t-f{color:#ffcf33}.t-s{color:#ffa98f}.t-n{color:#c8b6ff}.t-c{color:#6f97ab}
.code .now{background:#1d5a63;box-shadow:inset 3px 0 var(--accent)}
.app{width:240px;margin:12px auto;text-align:center;border:2px solid var(--muted);border-radius:6px;padding-bottom:20px;background:#dff1f7;color:#092c44}
.app-title{background:#092c44;color:#e6f4f8;padding:6px;font-weight:600}
.app-label{font-size:38px;font-weight:700;margin:20px 0 14px}
.app-btn{background:#092c44;color:#fff;border:0;border-radius:999px;padding:10px 36px}
.divec svg{display:block;width:100%;height:112px}
.divec text{font-family:var(--mono);font-size:12px;fill:var(--muted)}
.field{background:var(--deep);border:2px solid var(--line);border-radius:6px}
.tabs{gap:0}.tabs span{border:2px solid var(--line)}.tabs .on{background:var(--ink);color:var(--deep);border-color:var(--ink)}
.oops{background:var(--deep);border:2px solid var(--accent);border-radius:6px}
`;

// Each point is one executed step; depth is the value of hp after it.
const STEPS = [70, 70, 80, 80, 90, 90, 100, 100, 100, 100, -899, 100, 101, 102, 103, 104];
const x = (i) => 40 + i * 84;
const y = (v) => 16 + (v < 0 ? 92 : (110 - v) * 1.4);
const profile = `<svg viewBox="0 0 1400 126" preserveAspectRatio="none">
<path d="M${STEPS.map((v, i) => `${x(i)},${y(v)}`).join(' L')}" fill="none" stroke="#7fe0c8" stroke-width="2.5"/>
${STEPS.map((v, i) => `<circle cx="${x(i)}" cy="${y(v)}" r="${i === STEPS.length - 1 ? 8 : 4}" fill="${v < 0 ? '#ffa98f' : i === STEPS.length - 1 ? '#ffcf33' : '#7fe0c8'}"/>`).join('')}
<line x1="${x(15)}" y1="4" x2="${x(15)}" y2="122" stroke="#ffcf33" stroke-width="2"/>
<text x="${x(0) - 8}" y="58">70</text><text x="${x(6) - 10}" y="12">100</text><text x="${x(10) + 14}" y="112">-899, rolled back by careful</text><text x="${x(15) - 52}" y="12">now 104</text></svg>`;

export default {
  id: '4-deep-dive', name: 'Deep Dive', turtle: diverTurtle(), css,
  googleFonts: 'family=Barlow+Semi+Condensed:wght@400;500;600;700&family=IBM+Plex+Mono:wght@400;500',
  character: 'Precise, calm, instrument-like',
  world: 'A sea turtle’s dive computer',
  moment: 'Rewind is a dive profile: drag along your program’s history of hp',
  signature: 'One yellow “you are here” line across the history',
  shape: 'Edge-to-edge panels split by 2px lines, pill buttons, dense, dark theme',
  colors: [['Open water', '#0e3a57'], ['Depth', '#092c44'], ['Dive yellow', '#ffcf33'], ['Seafoam', '#7fe0c8'], ['Coral', '#ffa98f'], ['Surface light', '#e6f4f8']],
  fonts: ['Barlow Semi Condensed', 'Barlow Semi Condensed', 'IBM Plex Mono'],
  ide: `<main class="ide">
<header>${diverTurtle()}<strong>Tyrtle</strong>${controls()}</header>
<section class="gauge"><div class="reading"><h2>hp</h2><b>104</b></div><h2>Shells</h2>${SHELLS.map((s) => `<div class="shell"><span>peek(hp, ${s.n})</span><span>${s.v}</span></div>`).join('')}${variables()}<h2>Memory</h2>${memory(12)}</section>
<section class="ed">${editor()}</section>
<section class="appc"><h2>App</h2>${appWindow()}</section>
<section class="con"><h2>Console</h2>${console_()}</section>
<section class="divec"><h2>Rewind: hp over the last 16 steps</h2>${profile}</section>
</main>`,
};
