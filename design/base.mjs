// Page shell and the token sheet that every system renders under its IDE screen.

const BASE_CSS = `
*{box-sizing:border-box;margin:0;padding:0}
body{width:1440px;background:var(--bg);color:var(--ink);font-family:var(--ui);font-size:14px}
button,input{font:inherit;color:inherit}
.ide{width:1440px;height:900px;overflow:hidden;display:grid;gap:12px;padding:16px}
.ide>*{min-width:0;min-height:0}
.ic{width:14px;height:14px;fill:currentColor;flex:none}
.controls{display:flex;gap:8px}
.controls button{display:flex;align-items:center;gap:8px;height:36px;padding:0 16px;cursor:pointer}
.code{list-style:none;font-family:var(--mono);font-size:13.5px;line-height:23px}
.code li{display:flex;white-space:pre;position:relative}
.code b{width:40px;text-align:right;padding-right:14px;font-weight:400;color:var(--muted);flex:none}
.code code{font-family:inherit}
.out{font-family:var(--mono);line-height:22px}
.out .hint{color:var(--muted)}
.vars{width:100%;border-collapse:collapse;font-variant-numeric:tabular-nums}
.vars th{text-align:left;font-weight:500;color:var(--muted);font-size:12px;padding:0 8px 4px 0}
.vars td{padding:4px 8px 4px 0;font-family:var(--mono)}
.mem{display:grid;grid-template-columns:repeat(8,1fr);gap:4px}
.mem span{font-family:var(--mono);font-size:13px;text-align:center;padding:2px 0}
.mem small{display:block;font-size:11px;color:var(--muted)}
h2{font-family:var(--display);font-size:15px;font-weight:600;margin-bottom:8px}

.sheet{height:580px;padding:40px 32px 48px;display:grid;grid-template-columns:360px 1fr 420px;gap:48px}
.sheet h1{font-family:var(--display);font-size:40px;line-height:1.1;margin-bottom:16px}
.sheet h3{font-family:var(--display);font-size:16px;margin-bottom:16px}
.facts dt{color:var(--muted);font-size:12px;margin-top:12px}
.facts dd{line-height:1.5}
.swatches{display:grid;grid-template-columns:repeat(3,1fr);gap:12px}
.swatch i{display:block;height:64px;border-radius:var(--radius);box-shadow:inset 0 0 0 1px rgba(128,128,128,.35);margin-bottom:6px}
.swatch span{display:block;font-size:13px}
.swatch small{color:var(--muted);font-family:var(--mono);font-size:12px}
.type{margin-top:28px}
.type p{margin-bottom:10px}
.type .d{font-family:var(--display);font-size:28px}
.type .m{font-family:var(--mono);font-size:14px}
.states{display:flex;gap:12px;flex-wrap:wrap;margin-bottom:8px}
.states button{height:36px;padding:0 16px}
.states figure{display:flex;flex-direction:column;gap:6px;align-items:flex-start}
.states figcaption{font-size:12px;color:var(--muted)}
.field{width:100%;height:40px;padding:0 12px;margin:16px 0}
.tabs{display:flex;gap:4px;margin-bottom:16px}
.tabs span{padding:8px 14px}
.oops{display:flex;gap:12px;align-items:center;padding:12px 16px;line-height:1.45}
.oops .turtle{width:64px;flex:none}
`;

const state = (label, cls) => `<figure><button class="${cls}">Run</button><figcaption>${label}</figcaption></figure>`;

function sheet(t) {
  return `<section class="sheet">
<div><h1>${t.name}</h1><dl class="facts">
<dt>Character</dt><dd>${t.character}</dd><dt>World</dt><dd>${t.world}</dd><dt>The memorable part</dt><dd>${t.moment}</dd><dt>Signature detail</dt><dd>${t.signature}</dd><dt>Shape and spacing</dt><dd>${t.shape}</dd></dl></div>
<div><h3>Color</h3><div class="swatches">${t.colors.map(([n, h]) => `<div class="swatch"><i style="background:${h}"></i><span>${n}</span><small>${h}</small></div>`).join('')}</div>
<div class="type"><h3>Type</h3><p class="d">${t.fonts[0]}: a turtle carries its home</p><p>${t.fonts[1]}: saves a copy of x when you tuck it.</p><p class="m">${t.fonts[2]}: print peek(hp, 1) // 90</p></div></div>
<div><h3>Parts</h3><div class="states controls-demo">${state('Primary', 'run')}${state('Hover', 'run is-hover')}${state('Secondary', '')}${state('Disabled', 'is-off')}${state('Keyboard focus', 'is-focus')}</div>
<input class="field" value="Save as my-first-game" readonly aria-label="File name">
<div class="tabs"><span class="on">App</span><span>Console</span><span>Memory</span></div>
<div class="oops">${t.turtle}<p><strong>Oh shell. Line 15.</strong><br>check hp &gt; 0 was false, so I put hp back to 100.</p></div></div>
</section>`;
}

const STATE_CSS = `.states button.is-hover{filter:brightness(1.12)}.states button.is-off{opacity:.4}.states button.is-focus{outline:3px solid var(--focus);outline-offset:2px}`;

export const page = (t) => `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>Tyrtle: ${t.name}</title>
<link rel="preconnect" href="https://fonts.googleapis.com"><link href="https://fonts.googleapis.com/css2?${t.googleFonts}&display=block" rel="stylesheet">
<style>${BASE_CSS}${t.css}${STATE_CSS}</style></head><body>${t.ide}${sheet(t)}</body></html>`;
