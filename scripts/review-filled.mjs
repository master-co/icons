// Filled 01 review sheets: every filled state beside its outline at the native
// 16, 20 and 24 px masters, three corners, the thinnest and heaviest strokes,
// the pinned comparison sources, and the states in use. Reads the built core
// package; run `bun run build:icons` first.
//   node scripts/review-filled.mjs [out]   default docs/review/filled-01
import {mkdir, readFile, writeFile} from 'node:fs/promises';
import {existsSync} from 'node:fs';
import {resolve} from 'node:path';
import {chromium} from '@playwright/test';
import * as icons from '../packages/icons/dist/index.js';
import {referenceMarkup} from './lib/review-data.mjs';

const out = resolve(process.argv[2] || 'docs/review/filled-01');
await mkdir(out, {recursive: true});
const {renderSvg, strokeRanges} = icons;
const definitions = new Map(Object.values(icons).filter(value => value?.variants).map(value => [value.name, value]));
const scope = JSON.parse(await readFile('packages/icons/src/filled-scope.json', 'utf8'));
const pairs = scope.filter(entry => entry.styleOf).map(entry => [entry.styleOf, entry.name]);
const sizes = [16, 20, 24], corners = ['sharp', 'soft', 'rounded'];
const manifestFile = 'references/filled-01/manifest.json';
const references = existsSync(manifestFile) ? JSON.parse(await readFile(manifestFile, 'utf8')).references : [];
const glyph = (name, size, corner = 'soft', strokeWidth) => renderSvg(definitions.get(name), {size, opticalSize: size, corner, strokeWidth});
// Sources at 24 px: only the root's size changes, never a shape's own width or height.
const source = async ref => (await referenceMarkup(ref)).replace(/<svg\b[^>]*>/, root => root.replace(/\s(width|height)="[^"]*"/g, '').replace('<svg', '<svg width="24" height="24"'));

const style = `*{box-sizing:border-box}body{margin:0;padding:20px;background:#fff;color:#27272a;font:12px/1.4 system-ui,sans-serif}
body.dark{background:#18181b;color:#e4e4e7}h1{font-size:16px;margin:0 0 4px}p{margin:0 0 14px;color:#71717a}
table{border-collapse:collapse}th{font-weight:500;color:#71717a;text-align:center;padding:0 6px 6px}th:first-child{text-align:left}
td{padding:6px;text-align:center;vertical-align:middle;border-top:1px solid #e4e4e722}td:first-child{text-align:left;white-space:nowrap;padding-right:14px}
.set{display:inline-flex;gap:6px;align-items:center}.set+.set{margin-left:10px}.sep{border-left:1px solid #a1a1aa55}
small{display:block;color:#a1a1aa;font-size:10px}svg{display:block}`;

const header = `<tr><th>outline → filled</th>${corners.map(corner => `<th class="sep">${corner}<small>16 · 20 · 24</small></th>`).join('')}<th class="sep">min / max stroke<small>soft · 16 · 20 · 24</small></th><th class="sep">sources<small>pinned, 24</small></th></tr>`;
const rows = [];
for (const [base, name] of pairs) {
  const cells = corners.map(corner => `<td class="sep">${sizes.map(size => `<span class="set">${glyph(base, size, corner)}${glyph(name, size, corner)}</span>`).join('')}</td>`);
  const strokes = sizes.map(size => `<span class="set">${strokeRanges[size].map(width => glyph(name, size, 'soft', width)).join('')}</span>`).join('');
  const sources = (await Promise.all(references.filter(ref => ref.name === name).map(source))).join('');
  rows.push(`<tr><td>${base}<small>${name}</small></td>${cells.join('')}<td class="sep">${strokes}</td><td class="sep"><span class="set">${sources}</span></td></tr>`);
}
const record = `<tr><td>record<small>new outline, beside stop and circle</small></td>${corners.map(corner => `<td class="sep">${sizes.map(size => `<span class="set">${glyph('stop', size, corner)}${glyph('record', size, corner)}${glyph('circle', size, corner)}</span>`).join('')}</td>`).join('')}<td class="sep">${sizes.map(size => `<span class="set">${strokeRanges[size].map(width => glyph('record', size, 'soft', width)).join('')}</span>`).join('')}</td><td class="sep"><span class="set">${(await Promise.all(references.filter(ref => ref.name === 'record').map(source))).join('')}</span></td></tr>`;
const sheet = `<!doctype html><meta charset="utf-8"><style>${style}</style><body>
<h1>Filled 01 · filled states of media controls and toggles</h1>
<p>2026-12-22 · Native masters at 1:1. Each pair is the outline, then its filled state at the same size and corner. The filled edge is the outline's painted edge.</p>
<table>${header}${rows.join('')}${record}</table></body>`;

const button = (svg, text = '') => `<span class="button">${svg}${text ? `<span>${text}</span>` : ''}</span>`;
const context = `<!doctype html><meta charset="utf-8"><style>${style}
.row{display:flex;gap:28px;align-items:center;margin:0 0 18px}.player{display:flex;align-items:center;gap:10px;padding:8px 14px;border-radius:999px;background:#f4f4f5;font-size:13px}
.dark .player{background:#27272a}.bar{width:180px;height:4px;border-radius:2px;background:#d4d4d8;position:relative}.bar::before{content:"";position:absolute;inset:0 62% 0 0;background:currentColor;border-radius:2px}
.button{display:inline-flex;align-items:center;gap:6px;font-size:14px}.small .button{font-size:13px}.muted{color:rgb(39 39 42 / 55%)}.dark .muted{color:rgb(228 228 231 / 55%)}
.chip{display:inline-flex;align-items:center;gap:6px;padding:5px 10px;border:1px solid #d4d4d8;border-radius:8px;font-size:13px}.dark .chip{border-color:#3f3f46}</style><body>
<h1>Filled 01 · in use</h1><p>16 px beside 13–14 px text, 20 px in a player and a toolbar. Outline for the resting state, filled for the active one.</p>
<div class="row"><div class="player">${glyph('skip-back-filled', 16)}${glyph('play-filled', 20)}${glyph('skip-forward-filled', 16)}<span>0:42</span><span class="bar"></span><span>3:15</span></div>
<div class="player">${glyph('skip-back-filled', 16)}${glyph('pause-filled', 20)}${glyph('skip-forward-filled', 16)}<span>1:58</span><span class="bar"></span><span>3:15</span></div></div>
<div class="row"><div class="player">${glyph('record-filled', 20)}<span>錄製</span></div><div class="player">${glyph('stop-filled', 20)}<span>00:12 · 停止</span></div><div class="player">${glyph('stop-filled', 16)}<span>停止生成</span></div></div>
<div class="row small">${['heart', 'star', 'bookmark'].map(name => `<span class="chip">${glyph(name, 16)}${name}</span><span class="chip">${glyph(`${name}-filled`, 16)}${name} on</span>`).join('')}</div>
<div class="row">${['heart', 'star', 'bookmark'].map(name => button(glyph(name, 20)) + button(glyph(`${name}-filled`, 20))).join('')}${['play', 'pause', 'stop', 'record'].map(name => button(glyph(name, 20)) + button(glyph(`${name}-filled`, 20))).join('')}</div>
<div class="row muted">${['play', 'pause', 'stop', 'skip-forward', 'record', 'heart', 'star', 'bookmark'].map(name => glyph(`${name}-filled`, 20)).join('')}<span>55% currentColor</span></div>
</body>`;

// The interim consumer technique: fill="currentColor" on the outline's root.
// Under a translucent color its fill and the inner half of its stroke paint twice.
const rootFill = (name, size) => glyph(name, size).replace('fill="none"', 'fill="currentColor"');
const zoom = svg => svg.replace(/width="\d+" height="\d+"/, 'width="96" height="96"');
const translucent = `<!doctype html><meta charset="utf-8"><style>${style}td{padding:8px 12px}.muted{color:rgb(39 39 42 / 55%)}.dark .muted{color:rgb(228 228 231 / 55%)}</style><body>
<h1>Filled 01 · one paint per area</h1><p>55% currentColor. Left: an outline with fill="currentColor" on its root. Right: the filled drawing. Native 20 px, then the same at 96 px to show the band.</p>
<table class="muted">${['play', 'pause', 'stop', 'heart'].map(name => `<tr><td>${name}</td><td>${rootFill(name, 20)}</td><td>${glyph(`${name}-filled`, 20)}</td><td>${zoom(rootFill(name, 24))}</td><td>${zoom(glyph(`${name}-filled`, 24))}</td></tr>`).join('')}</table></body>`;

await writeFile(`${out}/sheet.html`, sheet);
await writeFile(`${out}/context.html`, context);
await writeFile(`${out}/translucent.html`, translucent);
const browser = await chromium.launch();
for (const dpr of [1, 2]) {
  const page = await browser.newPage({viewport: {width: 1440, height: 100}, deviceScaleFactor: dpr});
  await page.setContent(sheet);
  for (const theme of ['light', 'dark']) {
    await page.locator('body').evaluate((element, value) => { element.className = value; }, theme);
    await page.screenshot({path: `${out}/${theme}-${dpr}x.png`, fullPage: true});
  }
  if (dpr === 2) {
    await page.setViewportSize({width: 1120, height: 100});
    await page.setContent(context);
    await page.screenshot({path: `${out}/context.png`, fullPage: true});
    await page.locator('body').evaluate(element => { element.className = 'dark'; });
    await page.screenshot({path: `${out}/context-dark.png`, fullPage: true});
    await page.setViewportSize({width: 760, height: 100});
    await page.setContent(translucent);
    await page.screenshot({path: `${out}/translucent.png`, fullPage: true});
  }
  await page.close();
}
await browser.close();
console.log(`Filled review: ${pairs.length} pairs and record in ${out}`);
