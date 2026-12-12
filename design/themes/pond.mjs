import { editor, controls, console_, variables, memory, appWindow, SHELLS } from '../shared.mjs';
import { pondTurtle } from '../turtles.mjs';

const css = `
:root{--bg:#a8dcea;--ink:#14463a;--muted:#4d7268;--line:#cfe8e0;--accent:#ff8fa3;--leaf:#2f9e63;--radius:20px;--focus:#14463a;
--display:'Fredoka',sans-serif;--ui:'Fredoka',sans-serif;--mono:'Fira Code',monospace}
body{font-size:15px}
.ide{grid-template-columns:660px 1fr;grid-template-rows:72px 1fr 210px;grid-template-areas:"top top" "ed pond" "ed bottom";gap:16px;padding:16px 20px 20px}
header{grid-area:top;display:flex;align-items:center;gap:14px}
header .turtle{width:88px}header strong{font-family:var(--display);font-size:34px;font-weight:600;margin-right:auto}
.controls button,.states button{height:44px;border:3px solid var(--ink);border-radius:999px;background:#fff;box-shadow:0 4px 0 var(--ink);font-weight:500}
.controls button.run,.states button.run{background:var(--accent)}
h2{font-size:18px}
.sand{background:#fff;border:3px solid var(--ink);border-radius:24px;padding:14px 18px}
.ed{grid-area:ed;padding:18px 10px}
.t-k{color:#0b7a5f;font-weight:500}.t-f{color:#b4325a}.t-s{color:#9a5b00}.t-n{color:#5a3fb5}.t-c{color:#678a82}
.code .now{background:#ffe08a;border-radius:8px}
.pond{grid-area:pond;position:relative}
.pad{position:absolute;background:var(--leaf);border:3px solid var(--ink);border-radius:50%}
.main-pad{left:0;top:4px;width:392px;height:392px;display:grid;place-items:center;clip-path:polygon(0 0,100% 0,100% 40%,50% 50%,100% 49%,100% 100%,0 100%)}
.stage{position:absolute;left:54px;top:74px}
.app{width:236px;text-align:center;border:3px solid var(--ink);border-radius:22px;background:#fff;overflow:hidden;padding-bottom:20px}
.app-title{background:var(--ink);color:#fff;padding:8px;font-weight:500}
.app-label{font-size:40px;font-weight:600;margin:16px 0 12px}
.app-btn{background:var(--accent);border:3px solid var(--ink);border-radius:999px;box-shadow:0 4px 0 var(--ink);padding:6px 30px;font-weight:500}
.baby{clip-path:polygon(0 0,62% 0,50% 34%,76% 0,100% 0,100% 100%,0 100%);right:4px;bottom:6px;width:196px;height:196px;display:flex;flex-direction:column;align-items:center;justify-content:center;color:#fff;text-align:center;line-height:1.3}
.baby .turtle{width:96px}
.shells{position:absolute;right:0;top:0;width:220px}
.shell{display:flex;justify-content:space-between;align-items:center;background:#ffcf5c;border:3px solid var(--ink);border-radius:999px 999px 14px 14px;padding:8px 18px 6px;margin-bottom:8px;font-family:var(--mono);font-size:13px}
.shell b{font-family:var(--display);font-size:22px;font-weight:600}
.bottom{grid-area:bottom;display:grid;grid-template-columns:190px 1fr 190px;gap:12px}
.vars{font-size:14px}.vars th:last-child,.vars td:last-child{display:none}.vars .hot td{background:#ffe08a}
.mem{grid-template-columns:repeat(3,1fr)}.mem span{background:#e7f5f1;border-radius:10px}.mem span.set{background:#ffcf5c}
.sheet{background:#eaf7f4}
.field{background:#fff;border:3px solid var(--ink);border-radius:999px;padding:0 20px}
.tabs span{border-radius:999px}.tabs .on{background:var(--ink);color:#fff}
.oops{background:#fff;border:3px solid var(--ink);border-radius:24px}
`;

const shells = SHELLS.map((s) => `<div class="shell"><span>peek(hp, ${s.n})</span><b>${s.v}</b></div>`).join('');

export default {
  id: '5-lily-pond', name: 'Lily Pond', turtle: pondTurtle('turtle'), css,
  googleFonts: 'family=Fredoka:wght@400;500;600&family=Fira+Code:wght@400;500',
  character: 'Friendly, bright, roomy',
  world: 'A picture-book pond where every turtle has its own lily pad',
  moment: 'hatch puts a baby turtle on a second pad, so you see two things running',
  signature: 'Notched lily-pad shapes and chunky outlined buttons',
  shape: '3px outlines, 24px corners and circles, roomy, light theme',
  colors: [['Water', '#a8dcea'], ['Lily leaf', '#2f9e63'], ['Deep reed', '#14463a'], ['Lotus', '#ff8fa3'], ['Shell yellow', '#ffcf5c'], ['Foam', '#eaf7f4']],
  fonts: ['Fredoka', 'Fredoka', 'Fira Code'],
  ide: `<main class="ide">
<header>${pondTurtle('turtle')}<strong>Tyrtle</strong>${controls()}</header>
<section class="sand ed">${editor()}</section>
<section class="pond"><div class="pad main-pad"></div><div class="stage">${appWindow()}</div>
<div class="shells"><h2>Shells of hp</h2>${shells}</div>
<div class="pad baby">${pondTurtle('turtle')}<strong>Baby turtle</strong><span>hp += 1 every 2s</span></div></section>
<section class="bottom"><div class="sand"><h2>Console</h2>${console_()}</div><div class="sand"><h2>Variables</h2>${variables()}</div><div class="sand"><h2>Memory</h2>${memory(9)}</div></section>
</main>`,
};
