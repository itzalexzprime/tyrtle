// Content shared by all five mockups, so only the design differs between them.

export const CODE = `use math
let hp = 70
fn heal(x) { return x + 10 }

while hp < 100 {
  hp = heal(hp)
  tuck hp          // save a shell
}
print hp           // 100
print peek(hp, 1)  // 90
mem[0] = hp

careful {
  hp -= 999
  check hp > 0
} else { print "nope, undone" }

hatch {
  every 2s { hp += 1 }
}
window "My Game" {
  label "HP: {hp}"
  button "Heal" -> hp += 10
}
crawl for i in 1..3 { print i }`;

export const CURRENT_LINE = 25;

const TOKEN = /(\/\/.*$)|("[^"]*")|\b(use|let|fn|return|while|print|careful|check|else|hatch|every|window|label|button|crawl|for|in)\b|\b(tuck|peek|pop|heal|mem)\b|\b(\d+s?)\b/g;
const KINDS = ['c', 's', 'k', 'f', 'n'];

const escapeHtml = (text) => text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

function highlightLine(line) {
  const parts = [];
  let last = 0;
  for (const match of line.matchAll(TOKEN)) {
    const kind = KINDS[match.slice(1).findIndex((group) => group !== undefined)];
    parts.push(escapeHtml(line.slice(last, match.index)), `<span class="t-${kind}">${escapeHtml(match[0])}</span>`);
    last = match.index + match[0].length;
  }
  return parts.join('') + escapeHtml(line.slice(last));
}

export const editor = (gutterExtra = () => '') =>
  `<ol class="code">${CODE.split('\n').map((line, i) =>
    `<li class="${i + 1 === CURRENT_LINE ? 'now' : ''}"><b>${i + 1}</b>${gutterExtra(i + 1)}<code>${highlightLine(line)}</code></li>`).join('')}</ol>`;

const icon = (path) => `<svg class="ic" viewBox="0 0 16 16" aria-hidden="true">${path}</svg>`;
export const ICONS = {
  run: icon('<path d="M4 2.5v11l9-5.5z"/>'),
  stop: icon('<rect x="3.5" y="3.5" width="9" height="9" rx="1"/>'),
  step: icon('<path d="M3 3v10l7-5z"/><rect x="11" y="3" width="2.4" height="10"/>'),
  rewind: icon('<path d="M8 3v10L1 8zM15 3v10L8 8z"/>'),
};

export const controls = () =>
  `<div class="controls"><button class="run">${ICONS.run}Run</button><button>${ICONS.stop}Stop</button><button>${ICONS.step}Step</button><button>${ICONS.rewind}Rewind</button></div>`;

export const console_ = () =>
  `<div class="out"><p>100</p><p>90</p><p>nope, undone</p><p>1</p><p>2</p><p class="hint">crawling line 25, i is 2</p></div>`;

export const variables = () =>
  `<table class="vars"><tr><th>Name</th><th>Value</th><th>Changed on</th></tr>
<tr class="hot"><td>hp</td><td>104</td><td>line 19</td></tr><tr><td>i</td><td>2</td><td>line 25</td></tr><tr><td>heal</td><td>fn (x)</td><td>line 3</td></tr></table>`;

export const SHELLS = [{ n: 0, v: 100 }, { n: 1, v: 90 }, { n: 2, v: 80 }];

export const memory = (count = 24) =>
  `<div class="mem">${Array.from({ length: count }, (_, i) => `<span class="${i === 0 ? 'set' : ''}"><small>${i}</small>${i === 0 ? 100 : 0}</span>`).join('')}</div>`;

export const appWindow = () =>
  `<div class="app"><div class="app-title">My Game</div><p class="app-label">HP: 104</p><button class="app-btn">Heal</button></div>`;
