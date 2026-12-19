// Browser-level smoke test with headless Chrome: hangar -> sortie -> controls -> priced decision ->
// forced touchdown -> turnaround -> next sortie; then sortie 9 -> debrief. Checks console errors,
// exceptions and that no request leaves the local server.
import { mkdirSync, writeFileSync } from 'node:fs';
import { launchChrome } from './cdp.mjs';

const BASE = process.env.AIRLIFT_URL || 'http://127.0.0.1:9321';
const results = [];
function check(name, ok, detail = '') {
  results.push({ name, ok: Boolean(ok), detail });
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}${detail ? ' — ' + detail : ''}`);
}
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const chrome = await launchChrome({ port: 9348, width: 1024, height: 640 });
try {
  await chrome.setViewport(1024, 640, 1);
  await chrome.navigate(`${BASE}/?seed=9`);
  await chrome.waitFor('window.__airlift && window.__airlift.mode === "hangar"', 10000);
  check('hangar loads', (await chrome.evaluate('window.__airlift.mode')) === 'hangar');
  check('no console errors on hangar', chrome.consoleErrors.length === 0 && chrome.exceptions.length === 0, JSON.stringify([...chrome.consoleErrors, ...chrome.exceptions]));
  await sleep(300);
  const hangarShot = await chrome.screenshot('jpeg', 88, { x: 0, y: 0, width: 1024, height: 640 });
  mkdirSync('eye-check', { recursive: true });
  writeFileSync('eye-check/hangar.jpg', hangarShot);

  // Start sortie 1.
  await chrome.mouseClick(512, 320);
  await chrome.key('Enter', 'Enter', { vk: 13, text: '\r' });
  await chrome.waitFor('window.__airlift.mode === "flight"', 5000);
  check('Enter starts sortie 1', (await chrome.evaluate('window.__airlift.mode')) === 'flight' && (await chrome.evaluate('window.__airlift.campaign.sortieId')) === 1);

  // Controls change the model.
  const s0 = await chrome.evaluate('({bank: window.__airlift.flight.bank, pitch: window.__airlift.flight.pitch, thr: window.__airlift.flight.throttle, alt: window.__airlift.flight.altitude})');
  await chrome.keyDown('KeyD', 'd', 68);
  await sleep(350);
  await chrome.keyUp('KeyD', 'd', 68);
  const s1 = await chrome.evaluate('({bank: window.__airlift.flight.bank, heading: window.__airlift.flight.heading})');
  check('D rolls and turns', Math.abs(s1.bank) > 2, `bank ${s0.bank.toFixed(1)} -> ${s1.bank.toFixed(1)}`);
  await chrome.keyDown('KeyW', 'w', 87);
  await sleep(350);
  await chrome.keyUp('KeyW', 'w', 87);
  const s2 = await chrome.evaluate('({pitch: window.__airlift.flight.pitch, alt: window.__airlift.flight.altitude})');
  check('W pitches up', s2.pitch > 1, `pitch ${s0.pitch.toFixed(1)} -> ${s2.pitch.toFixed(1)}`);
  await chrome.keyDown('KeyR', 'r', 82);
  await sleep(300);
  await chrome.keyUp('KeyR', 'r', 82);
  const s3 = await chrome.evaluate('window.__airlift.flight.throttle');
  check('R adds throttle', s3 > s0.thr + 2, `${s0.thr.toFixed(0)} -> ${s3.toFixed(0)}`);
  await chrome.key('KeyC', 'c', { vk: 67 });
  check('C toggles cockpit view', (await chrome.evaluate('window.__airlift.flight.view')) === 'cockpit');
  await chrome.key('KeyC', 'c', { vk: 67 });
  await chrome.key('KeyG', 'g', { vk: 71 });
  await chrome.key('KeyL', 'l', { vk: 76 });
  const gearFlaps = await chrome.evaluate('({g: window.__airlift.flight.gearDown, f: window.__airlift.flight.flapsDown})');
  check('G and L toggle gear/flaps', gearFlaps.g === true && gearFlaps.f === true, JSON.stringify(gearFlaps));
  await chrome.key('KeyM', 'm', { vk: 77 });
  check('M opens chart', (await chrome.evaluate('window.__airlift.flight.chartOpen')) === true);
  await chrome.key('KeyM', 'm', { vk: 77 });
  await chrome.key('KeyP', 'p', { vk: 80 });
  check('P pauses', (await chrome.evaluate('window.__airlift.flight.paused')) === true);
  await chrome.key('KeyP', 'p', { vk: 80 });
  check('P resumes', (await chrome.evaluate('window.__airlift.flight.paused')) === false);

  // Priced decision: force bingo fuel.
  await chrome.evaluate('window.__airlift.flight.fuelKg = 80; true');
  await chrome.waitFor('window.__airlift.flight.decision && !window.__airlift.flight.decision.resolved', 3000);
  const dec = await chrome.evaluate('({title: window.__airlift.flight.decision.title, options: window.__airlift.flight.decision.options.map(o => [o.key, o.label, o.price])})');
  check('bingo decision opens with priced options', dec.title === 'BINGO FUEL' && dec.options.length === 2, JSON.stringify(dec.options));
  await chrome.key('Digit1', '1', { vk: 49, text: '1' });
  await sleep(150);
  const decAfter = await chrome.evaluate('({dropped: window.__airlift.flight.ringsDropped, log: window.__airlift.flight.decisionLog.length, resolved: window.__airlift.flight.decision.resolved})');
  check('1 resolves STRAIGHT IN (drops 2 rings)', decAfter.dropped === 2 && decAfter.log === 1 && decAfter.resolved === true, JSON.stringify(decAfter));

  // Force a clean touchdown on sortie 1.
  await chrome.evaluate(`(() => {
    const f = window.__airlift.flight;
    f.ringIndex = 2; f.routeNm = f.routeTotalNm; f.altitude = 0.2; f.sinkFpm = 176; f.speed = 78;
    f.gearDown = true; f.flapsDown = true; f.bank = 0; f.laneOffsetM = 0; f.xwind = 0; f.floatL = 100; f.floatR = 100;
    f.hull = 100; f.airframe = 100; f.fuelKg = 200; f.hardRisk = false; f.bounceCount = 0; f.porpoiseCount = 0; f.pitch = 0;
    return true;
  })()`);
  await chrome.waitFor('window.__airlift.mode === "turnaround"', 4000);
  const td = await chrome.evaluate('({mode: window.__airlift.mode, grade: window.__airlift.campaign.board[0].grade, rescued: window.__airlift.campaign.rescued, sortieId: window.__airlift.campaign.sortieId})');
  check('forced greaser touchdown -> turnaround', td.mode === 'turnaround' && td.grade === 'S' && td.rescued === 1 && td.sortieId === 2, JSON.stringify(td));
  await sleep(250);
  writeFileSync('eye-check/turnaround-live.jpg', await chrome.screenshot('jpeg', 88, { x: 0, y: 0, width: 1024, height: 640 }));

  // Turnaround: pick REFIT (3), Enter confirm -> sortie 2.
  const landfallBefore = await chrome.evaluate('window.__airlift.campaign.landfallSec');
  await chrome.key('Digit3', '3', { vk: 51, text: '3' });
  await sleep(100);
  await chrome.key('Enter', 'Enter', { vk: 13, text: '\r' });
  await chrome.waitFor('window.__airlift.mode === "flight" && window.__airlift.campaign.sortieId === 2', 4000);
  const afterTurn = await chrome.evaluate('({sortieId: window.__airlift.campaign.sortieId, refits: window.__airlift.campaign.refitsUsed, landfall: window.__airlift.campaign.landfallSec, upgrades: window.__airlift.campaign.upgrades})');
  check('turnaround REFIT advances to sortie 2 and costs 5 min', afterTurn.sortieId === 2 && afterTurn.refits === 1 && landfallBefore - afterTurn.landfall >= 299, JSON.stringify(afterTurn));

  // Sortie 9 -> forced touchdown -> debrief.
  await chrome.navigate(`${BASE}/?seed=9&sortie=9`);
  await chrome.waitFor('window.__airlift && window.__airlift.mode === "flight" && window.__airlift.campaign.sortieId === 9', 8000);
  await sleep(200);
  await chrome.evaluate(`(() => {
    const f = window.__airlift.flight;
    f.ringIndex = 12; f.routeNm = f.routeTotalNm; f.altitude = 0.2; f.sinkFpm = 176; f.speed = 78;
    f.gearDown = true; f.flapsDown = true; f.bank = 0; f.laneOffsetM = 0; f.xwind = 0; f.floatL = 100; f.floatR = 100;
    f.hull = 100; f.airframe = 100; f.fuelKg = 200; f.hardRisk = false; f.bounceCount = 0; f.porpoiseCount = 0; f.pitch = 0;
    return true;
  })()`);
  await chrome.waitFor('window.__airlift.mode === "debrief"', 5000);
  const deb = await chrome.evaluate(`(() => {
    const c = window.__airlift.campaign;
    return { mode: window.__airlift.mode, completed: c.completed, rescued: c.rescued, score: c.score, partsSum: Object.values(c.debriefParts || {}).reduce((a,b)=>a+b,0), sorties: c.board.filter(b=>b.status==='done').length };
  })()`);
  check('sortie 9 touchdown -> debrief 9/9', deb.mode === 'debrief' && deb.completed === true && deb.rescued === 9 && deb.sorties === 9, JSON.stringify(deb));
  check('debrief bars sum to score', deb.partsSum === deb.score, `${deb.partsSum} vs ${deb.score}`);
  await sleep(250);
  writeFileSync('eye-check/debrief-live.jpg', await chrome.screenshot('jpeg', 88, { x: 0, y: 0, width: 1024, height: 640 }));

  // R on debrief retries campaign; S changes seed and returns hangar.
  await chrome.key('KeyS', 's', { vk: 83 });
  await chrome.waitFor('window.__airlift.mode === "hangar"', 3000);
  check('S on debrief changes seed and returns hangar', (await chrome.evaluate('window.__airlift.seed')) === 10);

  // No external requests.
  const external = chrome.requests.filter((u) => !u.startsWith(BASE) && !u.startsWith('data:') && !u.startsWith('about:') && !u.startsWith('blob:'));
  check('no external network requests', external.length === 0, external.join(', '));
  check('no console errors in whole browser run', chrome.consoleErrors.length === 0 && chrome.exceptions.length === 0, JSON.stringify([...chrome.consoleErrors, ...chrome.exceptions]));
} finally {
  await chrome.close();
}
const failed = results.filter((r) => !r.ok);
console.log(`\n${results.length - failed.length}/${results.length} browser checks passed`);
if (failed.length) {
  console.error('FAILED:', failed.map((f) => f.name).join(', '));
  process.exit(1);
}
