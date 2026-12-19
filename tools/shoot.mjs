// Capture the four 1024x640 screenshots with headless Chrome (JPEG, <= 256 KiB each) and build
// eye-check contact sheets at 768 / 384 / 192 px widths. Requires the local server on :9321.
import { mkdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { launchChrome } from './cdp.mjs';

const BASE = process.env.AIRLIFT_URL || 'http://127.0.0.1:9321';
const SHOTS = [
  { name: '01-cover.jpg', query: '?shot=cover&seed=9' },
  { name: '02-cockpit.jpg', query: '?shot=cockpit&seed=9' },
  { name: '03-turnaround.jpg', query: '?shot=turnaround&seed=9' },
  { name: '04-debrief.jpg', query: '?shot=debrief&seed=9' },
];

mkdirSync('screenshots', { recursive: true });
mkdirSync('eye-check', { recursive: true });

const chrome = await launchChrome({ port: 9347, width: 1024, height: 640 });
const report = [];
try {
  await chrome.setViewport(1024, 640, 1);
  for (const shot of SHOTS) {
    await chrome.navigate(`${BASE}/${shot.query}`);
    await chrome.waitFor('window.__shotReady === true', 12000);
    await new Promise((r) => setTimeout(r, 250));
    const buf = await chrome.screenshot('jpeg', 90, { x: 0, y: 0, width: 1024, height: 640 });
    const path = join('screenshots', shot.name);
    writeFileSync(path, buf);
    const size = statSync(path).size;
    report.push({ name: shot.name, bytes: size, under256k: size <= 262144, consoleErrors: [...chrome.consoleErrors], exceptions: [...chrome.exceptions] });
    console.log(`${shot.name}: ${size} bytes${size <= 262144 ? '' : ' OVER 256KiB'}`);
  }
  if (chrome.exceptions.length) console.error('EXCEPTIONS', chrome.exceptions);
  if (chrome.consoleErrors.length) console.error('CONSOLE ERRORS', chrome.consoleErrors);

  // Eye-check contact sheets, 2x2 grid of the four shots.
  const imgs = SHOTS.map((s) => `data:image/jpeg;base64,${readFileSync(join('screenshots', s.name)).toString('base64')}`);
  for (const width of [768, 384, 192]) {
    const cellW = Math.floor(width / 2);
    const cellH = Math.round(cellW * 640 / 1024);
    const header = Math.max(18, Math.round(width / 32));
    const height = header + cellH * 2;
    const html = `<!doctype html><html><head><style>
      html,body{margin:0;background:#071722;color:#f4e6c8;font-family:Consolas,monospace;overflow:hidden}
      .h{height:${header}px;line-height:${header}px;text-align:center;font-size:${Math.max(8, Math.round(width/48))}px;font-weight:bold;letter-spacing:1px}
      .grid{display:grid;grid-template-columns:${cellW}px ${cellW}px;grid-template-rows:${cellH}px ${cellH}px;gap:0}
      img{width:${cellW}px;height:${cellH}px;display:block}
    </style></head><body><div class="h">NINTH BELL AIRLIFT · EYE CHECK ${width}PX${width >= 256 ? ' · 4 SHOTS' : ''}</div><div class="grid">${imgs.map((src) => `<img src="${src}">`).join('')}</div></body></html>`;
    const url = `data:text/html;charset=utf-8,${encodeURIComponent(html)}`;
    await chrome.setViewport(width, height, 1);
    await chrome.navigate(url);
    await new Promise((r) => setTimeout(r, 350));
    const sheet = await chrome.screenshot('jpeg', 92, { x: 0, y: 0, width, height });
    const p = join('eye-check', `sheet-${width}.jpg`);
    writeFileSync(p, sheet);
    console.log(`${p}: ${sheet.length} bytes (${width}x${height})`);
  }
  writeFileSync(join('eye-check', 'report.json'), JSON.stringify({ report, consoleErrors: chrome.consoleErrors, exceptions: chrome.exceptions }, null, 2));
} finally {
  await chrome.close();
}
