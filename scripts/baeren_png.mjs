// Draws the bears of the statistics page (FUE_TB in frontend-src/statistik/baeren.js) as PNG pictures for the push
// "Bears of the month": custom_components/todo_app/baeren/{fleiss,einkauf,tempo}-{0,1,2}.png, transparent, still
// (first moment of the animation). views.BearsImageView puts them together. Run again after changing a bear:
//   node scripts/baeren_png.mjs
// Needs Playwright with Chromium (not part of the build).
import { createRequire } from 'node:module';
import { readFileSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const src = readFileSync(join(root, 'frontend-src/statistik/baeren.js'), 'utf8');
const start = src.indexOf('const FUE_TB = (() => {');
const end = src.indexOf('\n})();', start);
if (start < 0 || end < 0) throw new Error('FUE_TB not found in frontend-src/statistik/baeren.js');
const block = src.slice(start, end + 6);

const { chromium } = createRequire(import.meta.url)('playwright');
const out = join(root, 'custom_components/todo_app/baeren');
mkdirSync(out, { recursive: true });
const H = 300; // height of the drawing in pixels (viewBox height 100)
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 800, height: 600 }, deviceScaleFactor: 1 });
await page.setContent('<!doctype html><html><body style="margin:0;background:transparent"></body></html>');
await page.addScriptTag({ content: `${block}\nwindow.FUE_TB = FUE_TB;` });
for (const art of ['fleiss', 'einkauf', 'tempo']) {
  for (let i = 0; i < 3; i++) {
    await page.evaluate(({ art, i, H }) => {
      const b = window.FUE_TB.baeren[art][i];
      const w = Number(/viewBox="0 0 (\d+) 100"/.exec(b.svg)[1]);
      // Room around the drawing for what reaches beyond the viewBox (speed lines, dust); the view trims it off
      document.body.innerHTML = `<style>${window.FUE_TB.css}</style><div id="b" style="display:inline-block;padding:${H / 5}px">` +
        `<div style="height:${H}px;width:${(H * w) / 100}px">${b.svg}</div></div>`;
      for (const a of document.getAnimations()) { a.pause(); a.currentTime = 0; }
    }, { art, i, H });
    const file = join(out, `${art}-${i}.png`);
    await page.locator('#b').screenshot({ path: file, omitBackground: true });
    console.log(file);
  }
}
await browser.close();
