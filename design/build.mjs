// Writes the five mockup pages and a gallery, then screenshots each with headless Edge.
// Usage: node design/build.mjs
import { writeFileSync, mkdirSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { dirname, join } from 'node:path';
import { tmpdir } from 'node:os';
import { page } from './base.mjs';
import carapace from './themes/carapace.mjs';
import notebook from './themes/notebook.mjs';
import pocket from './themes/pocket.mjs';
import dive from './themes/dive.mjs';
import pond from './themes/pond.mjs';

const EDGE = 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';
const WINDOW = '1440,1480';
const root = dirname(fileURLToPath(import.meta.url));
const themes = [carapace, notebook, pocket, dive, pond];

mkdirSync(join(root, 'shots'), { recursive: true });

for (const theme of themes) {
  const file = join(root, `${theme.id}.html`);
  writeFileSync(file, page(theme));
  execFileSync(EDGE, ['--headless=new', '--disable-gpu', '--hide-scrollbars', '--force-device-scale-factor=1',
    `--user-data-dir=${join(tmpdir(), 'tyrtle-shots')}`, '--virtual-time-budget=10000', `--window-size=${WINDOW}`,
    `--screenshot=${join(root, 'shots', `${theme.id}.png`)}`, pathToFileURL(file).href], { stdio: 'ignore', timeout: 60000 });
}

writeFileSync(join(root, 'index.html'), `<!doctype html><meta charset="utf-8"><title>Tyrtle design systems</title>
<style>body{font-family:system-ui;margin:32px auto;max-width:960px}img{width:100%;border:1px solid #999}a{display:block;margin-bottom:40px}</style>
<h1>Tyrtle: five design systems</h1>
${themes.map((t) => `<h2>${t.name}</h2><a href="${t.id}.html"><img src="shots/${t.id}.png" alt="${t.name} mockup"></a>`).join('\n')}`);
