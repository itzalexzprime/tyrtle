import { editor, controls, console_, variables, memory, appWindow, SHELLS } from '../shared.mjs';
import { carapaceTurtle } from '../turtles.mjs';

const css = `
:root{--bg:#24170f;--panel:#33231a;--ink:#f4e6c6;--muted:#b49c7c;--line:#4d3727;--accent:#e8a53c;--radius:4px;--focus:#f4e6c6;
--display:'Bricolage Grotesque',sans-serif;--ui:'Bricolage Grotesque',sans-serif;--mono:'JetBrains Mono',monospace}
.cut{clip-path:polygon(14px 0,calc(100% - 14px) 0,100% 14px,100% calc(100% - 14px),calc(100% - 14px) 100%,14px 100%,0 calc(100% - 14px),0 14px)}
.ide{grid-template-columns:688px 1fr 300px;grid-template-rows:56px 1fr 196px;grid-template-areas:"top top top" "ed app shells" "con vars mem"}
.panel{background:var(--panel);padding:16px 20px}
header{grid-area:top;display:flex;align-items:center;gap:16px}
header .turtle{width:64px}header strong{font-size:28px;font-weight:700;margin-right:auto}
.controls button,.states button{background:var(--panel);border:0;clip-path:polygon(10px 0,calc(100% - 10px) 0,100% 50%,calc(100% - 10px) 100%,10px 100%,0 50%);padding:0 22px}
.controls button.run,.states button.run{background:var(--accent);color:#24170f;font-weight:600}
.states button.is-focus{clip-path:none}
.t-k{color:#f0b450}.t-f{color:#f08f5a}.t-s{color:#c9cf7a}.t-n{color:#f7d9a0}.t-c{color:#96806a}
.code .now{background:#5a3d1c;box-shadow:inset 3px 0 var(--accent)}
.ed{grid-area:ed;padding:12px 8px}.code{line-height:22px}.appc{grid-area:app;display:grid;place-items:center}
.app{background:#f4e6c6;color:#24170f;width:240px;text-align:center;padding-bottom:28px;border-radius:12px;overflow:hidden}
.app-title{background:#8a5a22;color:#f4e6c6;padding:8px;font-weight:600}
.app-label{font-size:40px;font-weight:700;margin:24px 0 16px}
.app-btn{background:var(--accent);border:0;border-radius:8px;padding:10px 32px;font-weight:600}
.shells{grid-area:shells}
.scute{height:112px;width:200px;margin:0 auto -18px;display:grid;place-content:center;text-align:center;clip-path:polygon(25% 0,75% 0,100% 50%,75% 100%,25% 100%,0 50%)}
.scute b{font-size:34px;line-height:1}.scute small{font-family:var(--mono);font-size:12px}
.s0{background:var(--accent);color:#24170f}.s1{background:#a96f28}.s2{background:#6e4a24}
.shells p{margin-top:40px;color:var(--muted);line-height:1.5;text-align:center}
.con{grid-area:con}.varsc{grid-area:vars}.memc{grid-area:mem}
.mem{grid-template-columns:repeat(4,1fr)}.mem span{background:#24170f}.mem span.set{background:var(--accent);color:#24170f}.mem .set small{color:#24170f}
.vars .hot td{color:var(--accent)}
.sheet .facts dd{color:var(--ink)}
.field{background:var(--panel);border:1px solid var(--line);border-radius:4px}
.tabs span{border-bottom:3px solid transparent}.tabs .on{border-color:var(--accent)}
.oops{background:var(--panel);border-left:4px solid #f08f5a}
`;

const scutes = SHELLS.map((s) => `<div class="scute s${s.n}"><b>${s.v}</b><small>peek(hp, ${s.n})</small></div>`).join('');

export default {
  id: '1-carapace', name: 'Carapace', turtle: carapaceTurtle(), css,
  googleFonts: 'family=Bricolage+Grotesque:opsz,wght@12..96,400;12..96,600;12..96,700&family=JetBrains+Mono:wght@400;500',
  character: 'Warm, sturdy, geometric',
  world: 'Tortoiseshell and the hexagonal plates of a turtle shell',
  moment: 'Saved values stack as shell plates, newest on top',
  signature: 'Clipped hexagon corners on anything you press or save',
  shape: 'Cut corners, 4px grid, 12px between panels, dark theme',
  colors: [['Umber', '#24170f'], ['Plate', '#33231a'], ['Amber', '#e8a53c'], ['Horn', '#f4e6c6'], ['Coral clay', '#f08f5a'], ['Algae', '#c9cf7a']],
  fonts: ['Bricolage Grotesque', 'Bricolage Grotesque', 'JetBrains Mono'],
  ide: `<main class="ide">
<header>${carapaceTurtle()}<strong>Tyrtle</strong>${controls()}</header>
<section class="panel cut ed">${editor()}</section>
<section class="panel cut appc">${appWindow()}</section>
<section class="panel cut shells"><h2>Shells of hp</h2>${scutes}<p><code>pop hp</code> takes off the top plate and puts hp back to 90</p></section>
<section class="panel cut con"><h2>Console</h2>${console_()}</section>
<section class="panel cut varsc"><h2>Variables</h2>${variables()}</section>
<section class="panel cut memc"><h2>Memory</h2>${memory(12)}</section>
</main>`,
};
