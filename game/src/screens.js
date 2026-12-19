// Full-screen scenes: hangar, turnaround, debrief, pause and fail overlays.
import { COLORS, FONTS } from './config.js';
import { panel, fillRound, strokeRound, text, fitText, wrapText, drawBar, badge, formatScore6, formatClock, formatClockLong, drawDiamond, clamp } from './drawUtils.js';
import { drawSky, drawKarst, drawStormWall, drawSun } from './karstWorld.js';
import { drawSea, drawTargetRing } from './seaRenderer.js';
import { drawJunk, drawLighthouse, drawRescuees, drawRampScene, drawRampInset, drawMooredBoat, drawMechanic } from './rescueCast.js';
import { drawFlyingBoat } from './chaseCamera.js';
import { drawRain } from './rainAndSpray.js';
import { boardRows, currentSortie, campaignTotals, finalDebrief, formatDuration } from './sortieBoard.js';
import { sortieById } from './sorties.js';
import { previewTurnaround, turnaroundOptions, turnaroundSummary } from './turnaroundEconomy.js';
import { mechanicQuote, MECHANIC } from './mechanicCrew.js';
import { FEATS } from './featLedger.js';
import { debriefBars } from './scoreLedger.js';
import { SORTIES } from './sorties.js';

export const TURNAROUND_CARDS = [
  { id: 'refuel', x: 430, y: 296, w: 258, h: 310 },
  { id: 'repair', x: 708, y: 296, w: 258, h: 310 },
  { id: 'refit', x: 986, y: 296, w: 258, h: 310 },
];

export function turnaroundCardAt(px, py) {
  for (const c of TURNAROUND_CARDS) {
    if (px >= c.x && px <= c.x + c.w && py >= c.y && py <= c.y + c.h) return c.id;
  }
  return null;
}

function drawKeyPill(ctx, x, y, key, label, opts = {}) {
  const { fill = COLORS.cream, color = COLORS.ink, keyFill = COLORS.red, keyColor = COLORS.cream2, size = 10 } = opts;
  ctx.save();
  ctx.font = `${size}px ${FONTS.mono}`;
  const kw = Math.max(22, ctx.measureText(key).width + 12);
  ctx.font = `${size}px ${FONTS.mono}`;
  const lw = ctx.measureText(label).width;
  ctx.restore();
  const w = kw + lw + 16;
  fillRound(ctx, x, y, w, 24, 5, fill);
  fillRound(ctx, x, y, kw, 24, 5, keyFill);
  text(ctx, key, x + kw / 2, y + 16, { size, font: FONTS.mono, color: keyColor, align: 'center', weight: 'bold' });
  text(ctx, label, x + kw + 7, y + 16, { size, font: FONTS.mono, color, weight: 'bold' });
  return w;
}

function drawGradeBadge(ctx, x, y, grade, size = 24) {
  const color = grade === 'S' ? COLORS.green2 : grade === 'A' ? COLORS.teal2 : grade === 'B' ? COLORS.amber : grade === 'C' ? COLORS.orange : grade === 'F' ? COLORS.red : 'rgba(16,34,46,0.25)';
  fillRound(ctx, x, y, size, size, 5, grade ? color : 'rgba(16,34,46,0.12)');
  strokeRound(ctx, x, y, size, size, 5, grade ? '#fff3d0' : 'rgba(16,34,46,0.25)', 1.5);
  text(ctx, grade || '–', x + size / 2, y + size * 0.72, { size: size * 0.62, font: FONTS.display, color: grade ? COLORS.cream2 : 'rgba(16,34,46,0.4)', align: 'center' });
}

export function drawHangar(ctx, t, campaign, ui = {}) {
  const best = ui.best ?? campaign.best ?? 0;
  drawSky(ctx, t, { storm: 0.7 });
  drawSun(ctx, 560, 320, 44);
  drawKarst(ctx, t, 1.4, { storm: 0.7 });
  drawStormWall(ctx, t, 8.5, { intensity: 0.8 });
  drawSea(ctx, t, { storm: 0.7, swellPitch: 2, lane: 27, flareLit: true, sunX: 560 });
  drawJunk(ctx, 250, 470, 0.75, t, { sail: '#b33a2e', crew: true });
  drawJunk(ctx, 980, 492, 0.6, t, { sail: '#8f2f29', crew: false, flip: true });
  drawLighthouse(ctx, 1090, 390, 0.75, t, { beam: true });
  drawFlyingBoat(ctx, 700, 420, 1.15, -10, { t, floatL: 100, floatR: 100, engineR: 100, controlRoll: 0, bank: -10 });
  drawRain(ctx, t, { gust: 22, intensity: 0.55 });

  // Left dark panel.
  panel(ctx, 34, 70, 480, 600, { fill: 'rgba(7,23,34,0.9)', stroke: COLORS.brass, r: 12, lineWidth: 2.5, shadowBlur: 24 });
  fillRound(ctx, 34, 70, 480, 8, 4, COLORS.red);
  fitText(ctx, 'NINTH BELL AIRLIFT', 62, 142, 430, { size: 64, font: FONTS.display, color: COLORS.cream2, stroke: 'rgba(0,0,0,0.35)', strokeWidth: 6 });
  text(ctx, 'TYPHOON No.9 · HA LONG BAY', 64, 172, { size: 14, font: FONTS.mono, color: COLORS.amber, weight: 'bold' });
  text(ctx, 'Fly Hai Au 07 through nine rescue sorties before the storm wall closes the bay.', 64, 208, { size: 15, font: FONTS.sans, color: COLORS.cream2, weight: 'bold' });
  wrapText(ctx, 'Linh, you have one flying boat, one radio, and a mechanic with a five-minute refit. Thread the rings, hold the speed gate, land on the swell, and bring everyone home.', 64, 240, 420, 20, { size: 13, font: FONTS.sans, color: 'rgba(244,230,200,0.82)' });

  // Feature counts.
  const counts = [
    ['9', 'SORTIES'], ['18', 'STAGES'], ['3', 'STORM FRONTS'], ['18', 'REFITS'], ['20', 'FEATS'],
  ];
  for (let i = 0; i < counts.length; i += 1) {
    const cx = 64 + i * 86;
    fillRound(ctx, cx, 326, 78, 62, 7, 'rgba(244,230,200,0.08)');
    strokeRound(ctx, cx, 326, 78, 62, 7, 'rgba(185,138,62,0.45)', 1.5);
    text(ctx, counts[i][0], cx + 39, 360, { size: 28, font: FONTS.display, color: COLORS.amber, align: 'center' });
    text(ctx, counts[i][1], cx + 39, 378, { size: 7.5, font: FONTS.mono, color: COLORS.cream2, align: 'center', weight: 'bold' });
  }

  // Controls.
  text(ctx, 'CONTROLS', 64, 424, { size: 12, font: FONTS.mono, color: COLORS.amber, weight: 'bold' });
  const lines = [
    ['W/S', 'PITCH'], ['A/D', 'ROLL'], ['R/F', 'THROTTLE'], ['SPACE', 'FLARE / ACTION'],
    ['1/2', 'DECIDE'], ['1/2/3', 'PICK AT RAMP'], ['C', 'CHASE / COCKPIT'], ['G / L / B', 'GEAR / FLAPS / BRAKES'],
    ['M', 'CHART'], ['P', 'PAUSE'], ['R / S', 'RETRY / SEED'], ['ESC', 'HANGAR'],
  ];
  for (let i = 0; i < lines.length; i += 1) {
    const col = i % 2;
    const row = Math.floor(i / 2);
    const x = 64 + col * 214;
    const y = 444 + row * 30;
    fillRound(ctx, x, y, 62, 22, 4, COLORS.red);
    text(ctx, lines[i][0], x + 31, y + 15, { size: 10, font: FONTS.mono, color: COLORS.cream2, align: 'center', weight: 'bold' });
    text(ctx, lines[i][1], x + 70, y + 15, { size: 10.5, font: FONTS.mono, color: COLORS.cream2, weight: 'bold' });
  }

  // Start prompt.
  const blink = 0.72 + 0.28 * Math.sin(t * 4);
  fillRound(ctx, 64, 616, 420, 40, 8, `rgba(255,179,71,${0.92 * blink})`);
  strokeRound(ctx, 64, 616, 420, 40, 8, '#fff3d0', 2);
  text(ctx, 'ENTER OR CLICK TO START SORTIE 1', 274, 642, { size: 19, font: FONTS.display, color: COLORS.ink, align: 'center' });
  text(ctx, `SEED ${campaign.seed} · BEST ${formatScore6(best)} · DO NOT PRESS BLIND`, 64, 666, { size: 10, font: FONTS.mono, color: COLORS.muted, weight: 'bold' });

  // Right board preview.
  panel(ctx, 930, 110, 310, 500, { fill: COLORS.paper, stroke: COLORS.ink, r: 10, lineWidth: 2.5 });
  fillRound(ctx, 930, 110, 310, 38, 10, COLORS.red);
  ctx.fillStyle = COLORS.red;
  ctx.fillRect(930, 130, 310, 18);
  text(ctx, 'SORTIE BOARD', 1085, 137, { size: 20, font: FONTS.display, color: COLORS.cream2, align: 'center' });
  for (let i = 0; i < SORTIES.length; i += 1) {
    const s = SORTIES[i];
    const y = 160 + i * 44;
    if (i % 2 === 0) fillRound(ctx, 942, y, 286, 38, 5, 'rgba(16,34,46,0.05)');
    text(ctx, String(s.id), 956, y + 25, { size: 18, font: FONTS.display, color: COLORS.red });
    text(ctx, s.name, 978, y + 17, { size: 12, font: FONTS.mono, color: COLORS.ink, weight: 'bold' });
    text(ctx, `${s.front} · PHASE ${s.phase} · GUST ${s.gust}KT`, 978, y + 31, { size: 8.5, font: FONTS.mono, color: COLORS.ink2, weight: 'bold' });
    drawGradeBadge(ctx, 1188, y + 7, null, 24);
  }
  text(ctx, 'HAI AU 07 · RESCUE FLYING BOAT', 1085, 580, { size: 9, font: FONTS.mono, color: COLORS.amber2, align: 'center', weight: 'bold' });
  text(ctx, 'NINTH BELL AIRLIFT · FB1', 1085, 596, { size: 8, font: FONTS.mono, color: COLORS.muted, align: 'center', weight: 'bold' });
}

export function drawTurnaround(ctx, t, campaign, ui = {}) {
  const hovered = ui.hovered || null;
  const selected = ui.selected || null;
  const landfallSec = campaign.landfallSec ?? 3120;
  drawRampScene(ctx, t, { storm: 0.75, landfallSec });
  // Soft vignette for panels.
  const vg = ctx.createLinearGradient(0, 0, 0, 800);
  vg.addColorStop(0, 'rgba(4,12,18,0.55)');
  vg.addColorStop(0.25, 'rgba(4,12,18,0.1)');
  vg.addColorStop(0.75, 'rgba(4,12,18,0.1)');
  vg.addColorStop(1, 'rgba(4,12,18,0.7)');
  ctx.fillStyle = vg;
  ctx.fillRect(0, 0, 1280, 800);

  // Header.
  text(ctx, 'TURNAROUND', 34, 66, { size: 50, font: FONTS.display, color: COLORS.cream2, stroke: 'rgba(4,12,18,0.85)', strokeWidth: 7 });
  badge(ctx, 'PICK 1 OF 3', 318, 34, 138, 30, { fill: COLORS.red, color: COLORS.cream2, size: 15, font: FONTS.display, r: 6 });
  const lastId = Math.max(1, (campaign.sortieId || 2) - 1);
  const lastName = sortieById(lastId).name;
  text(ctx, `CUA VAN RAMP · AFTER SORTIE ${lastId}/9 · ${lastName}`, 36, 86, { size: 11, font: FONTS.mono, color: COLORS.amber2, weight: 'bold', stroke: 'rgba(4,12,18,0.7)', strokeWidth: 3 });
  // Clock.
  fillRound(ctx, 1010, 20, 236, 66, 9, 'rgba(7,23,34,0.9)');
  strokeRound(ctx, 1010, 20, 236, 66, 9, COLORS.amber, 2);
  text(ctx, 'LANDFALL', 1026, 42, { size: 10, font: FONTS.mono, color: COLORS.muted, weight: 'bold' });
  text(ctx, formatClockLong(landfallSec), 1230, 60, { size: 36, font: FONTS.display, color: COLORS.amber, align: 'right' });
  text(ctx, 'STORM CLOCK', 1026, 74, { size: 8, font: FONTS.mono, color: COLORS.red2, weight: 'bold' });

  // Dusk ramp scene inset: boat, mechanic, crates, stretcher, storm wall.
  drawRampInset(ctx, 430, 100, 814, 186, t, { storm: 0.75, flash: 0.45, landfallSec, swell: `${campaign.swellLabel || '1.8M / 7S'}` });
  // Stats strip.
  const sum = turnaroundSummary(campaign);
  fillRound(ctx, 438, 106, 798, 32, 7, 'rgba(7,23,34,0.9)');
  strokeRound(ctx, 438, 106, 798, 32, 7, 'rgba(185,138,62,0.75)', 2);
  text(ctx, `AIRFRAME ${sum.airframe}%`, 454, 128, { size: 13, font: FONTS.mono, color: COLORS.cream2, weight: 'bold' });
  text(ctx, `FUEL ${sum.fuelPct}% / ${sum.fuelKg}KG`, 630, 128, { size: 13, font: FONTS.mono, color: COLORS.amber, weight: 'bold' });
  text(ctx, `REFITS ${sum.refitsUsed}/${sum.refitsTotal}`, 844, 128, { size: 13, font: FONTS.mono, color: COLORS.cream2, weight: 'bold' });
  badge(ctx, `SAVE ${sum.savePct}%`, 1040, 111, 92, 22, { fill: COLORS.teal, color: COLORS.cream2, size: 11, font: FONTS.mono, r: 5 });
  text(ctx, 'vs REFUEL', 1226, 127, { size: 9, font: FONTS.mono, color: COLORS.muted, align: 'right', weight: 'bold' });

  // Board panel.
  panel(ctx, 30, 104, 360, 468, { fill: COLORS.paper, stroke: COLORS.ink, r: 10, lineWidth: 2.5, shadowBlur: 20 });
  fillRound(ctx, 30, 104, 360, 40, 10, COLORS.navy);
  ctx.fillStyle = COLORS.navy;
  ctx.fillRect(30, 126, 360, 18);
  text(ctx, 'SORTIE BOARD', 46, 132, { size: 21, font: FONTS.display, color: COLORS.cream2 });
  text(ctx, `${campaign.rescued || 0}/9 RESCUED`, 374, 131, { size: 11, font: FONTS.mono, color: COLORS.amber2, align: 'right', weight: 'bold' });
  const rows = boardRows(campaign);
  for (let i = 0; i < rows.length; i += 1) {
    const r = rows[i];
    const y = 154 + i * 44;
    if (r.isNext) {
      fillRound(ctx, 40, y, 340, 38, 6, 'rgba(255,179,71,0.32)');
      strokeRound(ctx, 40, y, 340, 38, 6, COLORS.red, 2);
    } else if (r.status === 'done') {
      fillRound(ctx, 40, y, 340, 38, 6, 'rgba(46,158,107,0.10)');
    }
    text(ctx, String(r.id), 54, y + 25, { size: 18, font: FONTS.display, color: r.isNext ? COLORS.red : COLORS.ink2 });
    text(ctx, r.name, 76, y + 17, { size: 12, font: FONTS.mono, color: COLORS.ink, weight: 'bold' });
    text(ctx, r.isNext ? 'NEXT' : r.status === 'done' ? 'DONE' : 'LOCKED', 76, y + 31, { size: 8.5, font: FONTS.mono, color: r.isNext ? COLORS.red : r.status === 'done' ? COLORS.green2 : 'rgba(16,34,46,0.45)', weight: 'bold' });
    drawGradeBadge(ctx, 344, y + 7, r.grade, 24);
  }

  // Mechanic quote panel.
  panel(ctx, 30, 586, 360, 124, { fill: COLORS.paper, stroke: COLORS.ink, r: 10, lineWidth: 2.5, shadowBlur: 20 });
  fillRound(ctx, 30, 586, 8, 124, 4, COLORS.red);
  text(ctx, '“', 50, 628, { size: 54, font: FONTS.serif, color: COLORS.red });
  text(ctx, `${MECHANIC.name} · ${MECHANIC.role.toUpperCase()}`, 86, 610, { size: 10, font: FONTS.mono, color: COLORS.red, weight: 'bold' });
  wrapText(ctx, mechanicQuote(campaign.sortieId || 5), 86, 630, 288, 17, { size: 12.5, font: FONTS.serif, color: COLORS.ink, weight: 'bold' });
  wrapText(ctx, '“Refit is five. Refuel is nine. The storm does not wait for either.”', 86, 686, 288, 12, { size: 9.5, font: FONTS.mono, color: COLORS.ink2, weight: 'bold' });

  // Cards.
  const opts = turnaroundOptions();
  let hoverPreview = null;
  for (let i = 0; i < TURNAROUND_CARDS.length; i += 1) {
    const rect = TURNAROUND_CARDS[i];
    const opt = opts[i];
    const preview = previewTurnaround(campaign, opt.id);
    const isHover = hovered === opt.id;
    const isSel = selected === opt.id;
    if (isHover || isSel) hoverPreview = preview;
    const lift = isHover || isSel ? -6 : 0;
    const x = rect.x;
    const y = rect.y + lift;
    panel(ctx, x, y, rect.w, rect.h, { fill: COLORS.paper, stroke: isSel ? COLORS.red : isHover ? opt.accent : COLORS.ink, r: 12, lineWidth: isSel || isHover ? 4 : 2.5, shadowBlur: isHover || isSel ? 26 : 14 });
    fillRound(ctx, x, y, rect.w, 64, 12, opt.accent);
    ctx.fillStyle = opt.accent;
    ctx.fillRect(x, y + 48, rect.w, 16);
    // Key circle.
    fillRound(ctx, x + 14, y + 14, 38, 38, 19, COLORS.ink);
    text(ctx, String(opt.key), x + 33, y + 42, { size: 24, font: FONTS.display, color: COLORS.cream2, align: 'center' });
    text(ctx, opt.title, x + 64, y + 44, { size: 34, font: FONTS.display, color: COLORS.ink });
    // Cost badge.
    badge(ctx, `-${opt.costMin} MIN`, x + rect.w - 92, y + 18, 78, 26, { fill: COLORS.ink, color: COLORS.cream2, size: 12, font: FONTS.mono, r: 5 });
    // Big icon.
    const icon = opt.id === 'refuel' ? '⛽' : opt.id === 'repair' ? '🛠' : '⚙';
    text(ctx, icon, x + rect.w / 2, y + 108, { size: 34, font: FONTS.sans, color: COLORS.ink, align: 'center' });
    // Lines.
    for (let j = 0; j < preview.lines.length; j += 1) {
      const line = preview.lines[j];
      const ly = y + 142 + j * 27;
      fillRound(ctx, x + 18, ly - 17, rect.w - 36, 23, 5, j === preview.lines.length - 1 ? 'rgba(217,72,47,0.10)' : 'rgba(16,34,46,0.06)');
      fitText(ctx, line, x + rect.w / 2, ly, rect.w - 40, { size: 13.5, font: FONTS.mono, color: j === 0 ? COLORS.ink : COLORS.ink2, align: 'center', weight: 'bold' });
    }
    // Hover delta.
    if (isHover || isSel) {
      fillRound(ctx, x + 12, y + rect.h - 62, rect.w - 24, 52, 7, 'rgba(20,145,155,0.14)');
      strokeRound(ctx, x + 12, y + rect.h - 62, rect.w - 24, 52, 7, COLORS.teal2, 1.5);
      wrapText(ctx, preview.hover, x + rect.w / 2, y + rect.h - 44, rect.w - 40, 12, { size: 8.8, font: FONTS.mono, color: COLORS.ink, align: 'center', weight: 'bold' });
    } else {
      text(ctx, opt.id === 'refit' ? 'SAVE 44%' : opt.id === 'refuel' ? 'CLIMB PENALTY' : 'FLOAT PATCH', x + rect.w / 2, y + rect.h - 18, { size: 10, font: FONTS.mono, color: opt.accent, align: 'center', weight: 'bold' });
    }
  }

  // Hover / selected delta strip.
  fillRound(ctx, 430, 614, 814, 42, 8, 'rgba(7,23,34,0.9)');
  strokeRound(ctx, 430, 614, 814, 42, 8, hoverPreview ? COLORS.teal3 : 'rgba(185,138,62,0.65)', 2);
  if (hoverPreview) {
    text(ctx, `${hoverPreview.title} · DELTA PREVIEW`, 446, 630, { size: 9.5, font: FONTS.mono, color: COLORS.amber2, weight: 'bold' });
    text(ctx, hoverPreview.hover, 446, 647, { size: 11.5, font: FONTS.mono, color: COLORS.cream2, weight: 'bold' });
  } else {
    text(ctx, 'HOVER OR PICK A CARD · DELTA PREVIEW', 446, 630, { size: 9.5, font: FONTS.mono, color: COLORS.amber2, weight: 'bold' });
    text(ctx, '1 REFUEL · 2 REPAIR · 3 REFIT · CLICK A CARD · ENTER CONFIRM', 446, 647, { size: 11.5, font: FONTS.mono, color: COLORS.cream2, weight: 'bold' });
  }

  // Next sortie banner.
  const next = currentSortie(campaign);
  fillRound(ctx, 430, 664, 814, 48, 8, 'rgba(255,179,71,0.94)');
  strokeRound(ctx, 430, 664, 814, 48, 8, '#fff3d0', 2);
  text(ctx, `NEXT: ${next ? next.name : 'LAST LIGHT'}`, 446, 686, { size: 20, font: FONTS.display, color: COLORS.ink });
  text(ctx, next ? `${next.front} · PHASE ${next.phase} · GUST ${next.gust}KT · LANE ${next.lane} · SWELL ${next.swell.height}M/${next.swell.period}S` : '', 446, 703, { size: 9.5, font: FONTS.mono, color: COLORS.ink, weight: 'bold' });
  text(ctx, selected ? `SELECTED: ${selected.toUpperCase()} — ENTER TO CONFIRM` : 'PICK 1 OF 3', 1228, 694, { size: 12, font: FONTS.mono, color: COLORS.red, align: 'right', weight: 'bold' });

  // Bottom keys.
  fillRound(ctx, 30, 752, 1220, 34, 7, 'rgba(7,23,34,0.92)');
  strokeRound(ctx, 30, 752, 1220, 34, 7, 'rgba(185,138,62,0.55)', 1.5);
  text(ctx, '1 REFUEL  ·  2 REPAIR  ·  3 REFIT  ·  CLICK CARD  ·  ENTER CONFIRM  ·  ESC HANGAR  ·  HOVER FOR DELTA', 640, 774, { size: 11.5, font: FONTS.mono, color: COLORS.cream2, align: 'center', weight: 'bold' });
  void t;
}

export function drawDebrief(ctx, t, campaign, ui = {}) {
  const debrief = finalDebrief(campaign);
  const totals = debrief.totals;
  const last = debrief.lastResult || {};
  const landing = last.landing || {};
  const trace = debrief.trace || [];
  const seed = campaign.seed ?? 9;

  // Background.
  const g = ctx.createLinearGradient(0, 0, 0, 800);
  g.addColorStop(0, '#071a26');
  g.addColorStop(0.5, '#0b2a36');
  g.addColorStop(1, '#06141e');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 1280, 800);
  // Faint chart lines.
  ctx.strokeStyle = 'rgba(101,224,230,0.06)';
  ctx.lineWidth = 1;
  for (let i = 0; i < 16; i += 1) {
    ctx.beginPath();
    ctx.moveTo(0, i * 54 + Math.sin(t * 0.2 + i) * 8);
    ctx.lineTo(1280, i * 54 + 20 + Math.cos(t * 0.2 + i) * 8);
    ctx.stroke();
  }

  // Header.
  text(ctx, 'EVERYONE HOME', 34, 68, { size: 58, font: FONTS.display, color: COLORS.cream2, stroke: 'rgba(0,0,0,0.4)', strokeWidth: 6 });
  text(ctx, `LANDFALL ${formatClock(debrief.landfallSec)} AFTER TOUCHDOWN · ${totals.rescued}/${totals.rescuedTotal} RESCUED · SORTIE 9/9 LAST LIGHT COMPLETE`, 38, 92, { size: 13, font: FONTS.mono, color: COLORS.amber, weight: 'bold' });
  // Score block.
  fillRound(ctx, 930, 16, 320, 78, 10, 'rgba(7,23,34,0.9)');
  strokeRound(ctx, 930, 16, 320, 78, 10, COLORS.amber, 2);
  text(ctx, 'FINAL SCORE', 946, 38, { size: 10, font: FONTS.mono, color: COLORS.muted, weight: 'bold' });
  text(ctx, formatScore6(debrief.score), 1234, 62, { size: 42, font: FONTS.display, color: COLORS.amber, align: 'right' });
  badge(ctx, debrief.newBest ? 'NEW BEST' : `BEST ${formatScore6(debrief.best)}`, 1086, 70, 128, 20, { fill: debrief.newBest ? COLORS.red : COLORS.teal, color: COLORS.cream2, size: 10, font: FONTS.mono, r: 5 });

  // Recorder graph panel.
  panel(ctx, 30, 108, 760, 300, { fill: COLORS.paper, stroke: COLORS.ink, r: 10, lineWidth: 2.5, shadowBlur: 18 });
  fillRound(ctx, 30, 108, 760, 36, 10, COLORS.navy);
  ctx.fillStyle = COLORS.navy;
  ctx.fillRect(30, 126, 760, 18);
  text(ctx, 'TOUCHDOWN RECORDER · 10 HZ · SORTIE 9 LAST LIGHT', 46, 132, { size: 15, font: FONTS.display, color: COLORS.cream2 });
  text(ctx, `${trace.length} SAMPLES · ${trace.length ? trace[trace.length - 1].t.toFixed(1) : '0.0'}S · ALTITUDE / SPEED / EVENTS`, 774, 132, { size: 9, font: FONTS.mono, color: COLORS.amber2, align: 'right', weight: 'bold' });
  drawRecorderGraph(ctx, trace, 56, 158, 708, 220, t);

  // Touchdown panel.
  panel(ctx, 806, 108, 444, 300, { fill: COLORS.paper, stroke: COLORS.ink, r: 10, lineWidth: 2.5, shadowBlur: 18 });
  fillRound(ctx, 806, 108, 444, 36, 10, COLORS.red);
  ctx.fillStyle = COLORS.red;
  ctx.fillRect(806, 126, 444, 18);
  text(ctx, 'TOUCHDOWN PLAN', 822, 132, { size: 15, font: FONTS.display, color: COLORS.cream2 });
  text(ctx, 'SORTIE 9 · LANE 27', 1234, 132, { size: 10, font: FONTS.mono, color: COLORS.cream2, align: 'right', weight: 'bold' });
  text(ctx, landing.grade || 'GREASER', 826, 204, { size: 50, font: FONTS.display, color: COLORS.green2 });
  text(ctx, 'TOUCHDOWN GRADE', 828, 222, { size: 10, font: FONTS.mono, color: COLORS.ink2, weight: 'bold' });
  // Grade stamp.
  ctx.save();
  ctx.translate(1160, 184);
  ctx.rotate(-0.12);
  fillRound(ctx, -38, -38, 76, 76, 10, 'rgba(217,72,47,0.10)');
  strokeRound(ctx, -38, -38, 76, 76, 10, COLORS.red, 4.5);
  text(ctx, landing.letter || 'S', 0, 19, { size: 62, font: FONTS.display, color: COLORS.red, align: 'center' });
  ctx.restore();
  text(ctx, formatScore6(debrief.score), 1160, 242, { size: 23, font: FONTS.display, color: COLORS.ink, align: 'center' });
  text(ctx, debrief.newBest ? 'NEW BEST' : 'BEST', 1160, 256, { size: 9.5, font: FONTS.mono, color: COLORS.red, align: 'center', weight: 'bold' });
  // Metrics.
  const metrics = [
    ['SINK', `${Math.round(landing.sinkFpm ?? 176)} FPM`],
    ['SPEED', `${Math.round(landing.speedKt ?? 52)} KT`],
    ['OFFSET', `${(landing.offsetM ?? 1.7).toFixed(1)} M`],
    ['CRAB', `${Math.round(landing.crabDeg ?? 3)}°`],
    ['FLOAT SYM', `${Math.round(landing.floatSymmetry ?? 98)}%`],
    ['SWELL', landing.swellPhase || 'TROUGH'],
  ];
  for (let i = 0; i < metrics.length; i += 1) {
    const col = i % 2;
    const row = Math.floor(i / 2);
    const mx = 826 + col * 200;
    const my = 264 + row * 44;
    fillRound(ctx, mx, my, 188, 38, 6, 'rgba(16,34,46,0.06)');
    text(ctx, metrics[i][0], mx + 10, my + 15, { size: 9, font: FONTS.mono, color: COLORS.ink2, weight: 'bold' });
    text(ctx, metrics[i][1], mx + 178, my + 29, { size: 18, font: FONTS.display, color: COLORS.ink, align: 'right' });
  }
  text(ctx, 'TOUCHDOWN DIAMOND ON RECORDER', 826, 398, { size: 9, font: FONTS.mono, color: COLORS.teal2, weight: 'bold' });

  // Stats panel.
  panel(ctx, 30, 424, 300, 316, { fill: COLORS.paper, stroke: COLORS.ink, r: 10, lineWidth: 2.5, shadowBlur: 18 });
  fillRound(ctx, 30, 424, 300, 34, 10, COLORS.navy);
  ctx.fillStyle = COLORS.navy;
  ctx.fillRect(30, 442, 300, 16);
  text(ctx, 'CAMPAIGN STATS', 46, 447, { size: 16, font: FONTS.display, color: COLORS.cream2 });
  const statRows = [
    ['SORTIES', `${totals.sorties}`],
    ['RESCUED', `${totals.rescued}/${totals.rescuedTotal}`],
    ['RINGS', `${totals.ringsPct}%`],
    ['LADDER', `${totals.ladder}x`],
    ['CLEAN', `${totals.clean}`],
    ['FUEL', `${totals.fuel}KG`],
    ['DAMAGE', `${totals.damage}%`],
    ['TIME', formatDuration(totals.timeSec)],
  ];
  for (let i = 0; i < statRows.length; i += 1) {
    const y = 480 + i * 31;
    if (i % 2 === 0) fillRound(ctx, 42, y - 20, 276, 28, 4, 'rgba(16,34,46,0.05)');
    text(ctx, statRows[i][0], 54, y, { size: 12, font: FONTS.mono, color: COLORS.ink2, weight: 'bold' });
    text(ctx, statRows[i][1], 306, y, { size: 17, font: FONTS.display, color: COLORS.ink, align: 'right' });
  }

  // Score bars panel.
  panel(ctx, 344, 424, 430, 316, { fill: COLORS.paper, stroke: COLORS.ink, r: 10, lineWidth: 2.5, shadowBlur: 18 });
  fillRound(ctx, 344, 424, 430, 34, 10, COLORS.teal);
  ctx.fillStyle = COLORS.teal;
  ctx.fillRect(344, 442, 430, 16);
  text(ctx, 'SCORE BARS', 360, 447, { size: 16, font: FONTS.display, color: COLORS.cream2 });
  text(ctx, formatScore6(debrief.score), 758, 447, { size: 16, font: FONTS.display, color: COLORS.cream2, align: 'right' });
  const bars = debriefBars(debrief.parts);
  const maxVal = Math.max(...bars.map((b) => b.value), 1);
  for (let i = 0; i < bars.length; i += 1) {
    const b = bars[i];
    const y = 476 + i * 27;
    text(ctx, b.label, 360, y + 12, { size: 10, font: FONTS.mono, color: COLORS.ink, weight: 'bold' });
    drawBar(ctx, 438, y, 230, 12, b.value / maxVal, { bg: 'rgba(16,34,46,0.12)', fill: i % 2 ? COLORS.amber : COLORS.teal2, r: 4 });
    text(ctx, String(b.value), 758, y + 12, { size: 11, font: FONTS.mono, color: COLORS.ink, align: 'right', weight: 'bold' });
  }

  // Feats / fronts / incident panel.
  panel(ctx, 788, 424, 462, 316, { fill: COLORS.paper, stroke: COLORS.ink, r: 10, lineWidth: 2.5, shadowBlur: 18 });
  fillRound(ctx, 788, 424, 462, 34, 10, COLORS.red);
  ctx.fillStyle = COLORS.red;
  ctx.fillRect(788, 442, 462, 16);
  text(ctx, `FEATS ${totals.feats}/${totals.featsTotal}`, 804, 447, { size: 16, font: FONTS.display, color: COLORS.cream2 });
  text(ctx, `STORM EYES ${totals.stormEyes}/6`, 1234, 446, { size: 10, font: FONTS.mono, color: COLORS.cream2, align: 'right', weight: 'bold' });
  const earned = campaign.feats?.earned || [];
  for (let i = 0; i < FEATS.length; i += 1) {
    const col = i % 10;
    const row = Math.floor(i / 10);
    const fx = 804 + col * 43;
    const fy = 470 + row * 42;
    const lit = earned.includes(FEATS[i].id);
    fillRound(ctx, fx, fy, 36, 34, 6, lit ? COLORS.amber : 'rgba(16,34,46,0.08)');
    strokeRound(ctx, fx, fy, 36, 34, 6, lit ? COLORS.red : 'rgba(16,34,46,0.2)', lit ? 2 : 1);
    text(ctx, FEATS[i].icon, fx + 18, fy + 22, { size: 16, font: FONTS.sans, color: lit ? COLORS.ink : 'rgba(16,34,46,0.35)', align: 'center', weight: 'bold' });
  }
  // Fronts outrun.
  text(ctx, 'FRONTS OUTRUN', 804, 566, { size: 10, font: FONTS.mono, color: COLORS.ink2, weight: 'bold' });
  const fronts = ['OUTER BAND', 'GUST FRONT', 'NINTH BELL'];
  for (let i = 0; i < fronts.length; i += 1) {
    const done = (debrief.frontsOutrun || []).includes(fronts[i]);
    badge(ctx, `${fronts[i]} ${done ? '✓' : '·'}`, 804 + i * 146, 574, 138, 22, { fill: done ? COLORS.teal : 'rgba(16,34,46,0.12)', color: done ? COLORS.cream2 : COLORS.ink2, size: 9.5, font: FONTS.mono, r: 5 });
  }
  // Incident.
  const inc = (debrief.incidents || []).find((x) => x.type === 'HARD') || debrief.incidents?.[debrief.incidents.length - 1];
  fillRound(ctx, 804, 606, 430, 50, 7, 'rgba(217,72,47,0.12)');
  strokeRound(ctx, 804, 606, 430, 50, 7, COLORS.red, 1.5);
  text(ctx, inc ? 'INCIDENT · RECOVERED' : 'INCIDENT LOG · CLEAN', 816, 624, { size: 9, font: FONTS.mono, color: COLORS.red, weight: 'bold' });
  text(ctx, inc ? `HARD ${inc.sinkFpm} FPM · GEAR ${inc.gearBefore}→${inc.gearAfter} · HULL ${inc.hullBefore}→${inc.hullAfter}` : 'NO HARD LANDINGS · GEAR 100 · HULL 100 · ALL HOME', 816, 644, { size: 13, font: FONTS.mono, color: COLORS.ink, weight: 'bold' });
  // Landing streak ladder.
  text(ctx, 'LANDING STREAK', 804, 676, { size: 10, font: FONTS.mono, color: COLORS.ink2, weight: 'bold' });
  const streak = ['GREASER', 'FIRM', 'HARD', 'BOUNCE', 'PORPOISE'];
  for (let i = 0; i < streak.length; i += 1) {
    const active = streak[i] === (landing.grade || 'GREASER');
    badge(ctx, streak[i], 804 + i * 86, 684, 80, 20, { fill: active ? COLORS.green2 : 'rgba(16,34,46,0.10)', color: active ? COLORS.cream2 : COLORS.ink2, size: 8.5, font: FONTS.mono, r: 4 });
  }
  text(ctx, 'EVERYONE HOME · 9/9 RESCUED · NO CRASH', 1234, 724, { size: 10, font: FONTS.mono, color: COLORS.green2, align: 'right', weight: 'bold' });

  // Bottom buttons.
  fillRound(ctx, 30, 752, 1220, 36, 8, 'rgba(7,23,34,0.92)');
  strokeRound(ctx, 30, 752, 1220, 36, 8, 'rgba(185,138,62,0.6)', 2);
  text(ctx, `R RETRY  ·  S SEED ${seed}  ·  ESC HANGAR  ·  ENTER HANGAR`, 640, 776, { size: 14, font: FONTS.mono, color: COLORS.cream2, align: 'center', weight: 'bold' });
  text(ctx, `SEED ${seed}`, 1234, 776, { size: 11, font: FONTS.mono, color: COLORS.amber2, align: 'right', weight: 'bold' });
  void ui;
}

function drawRecorderGraph(ctx, trace, x, y, w, h, t) {
  // Grid.
  fillRound(ctx, x, y, w, h, 6, '#fbf4e2');
  strokeRound(ctx, x, y, w, h, 6, COLORS.ink2, 1.5);
  ctx.save();
  ctx.strokeStyle = 'rgba(16,34,46,0.14)';
  ctx.lineWidth = 1;
  for (let i = 1; i < 8; i += 1) {
    ctx.beginPath();
    ctx.moveTo(x + (w * i) / 8, y);
    ctx.lineTo(x + (w * i) / 8, y + h);
    ctx.stroke();
  }
  for (let i = 1; i < 5; i += 1) {
    ctx.beginPath();
    ctx.moveTo(x, y + (h * i) / 5);
    ctx.lineTo(x + w, y + (h * i) / 5);
    ctx.stroke();
  }
  ctx.restore();
  if (!trace || trace.length < 2) {
    text(ctx, 'NO TRACE', x + w / 2, y + h / 2, { size: 16, font: FONTS.mono, color: COLORS.ink2, align: 'center', weight: 'bold' });
    return;
  }
  const maxAlt = Math.max(600, ...trace.map((s) => s.altitude));
  const maxSpeed = Math.max(100, ...trace.map((s) => s.speed));
  const minSpeed = Math.min(40, ...trace.map((s) => s.speed));
  const maxT = trace[trace.length - 1].t || 1;
  const px = (tt) => x + 8 + (tt / maxT) * (w - 16);
  const pyAlt = (a) => y + h - 10 - (a / maxAlt) * (h - 24);
  const pySpd = (s) => y + h - 10 - ((s - minSpeed) / Math.max(1, maxSpeed - minSpeed)) * (h - 24);

  // Altitude fill and line.
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(px(trace[0].t), y + h - 10);
  for (const s of trace) ctx.lineTo(px(s.t), pyAlt(s.altitude));
  ctx.lineTo(px(trace[trace.length - 1].t), y + h - 10);
  ctx.closePath();
  ctx.fillStyle = 'rgba(255,179,71,0.18)';
  ctx.fill();
  ctx.restore();
  ctx.save();
  ctx.strokeStyle = COLORS.orange;
  ctx.lineWidth = 2.6;
  ctx.lineJoin = 'round';
  ctx.beginPath();
  for (let i = 0; i < trace.length; i += 1) {
    const sx = px(trace[i].t);
    const sy = pyAlt(trace[i].altitude);
    if (i === 0) ctx.moveTo(sx, sy);
    else ctx.lineTo(sx, sy);
  }
  ctx.stroke();
  ctx.restore();
  // Speed line.
  ctx.save();
  ctx.strokeStyle = COLORS.red;
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  for (let i = 0; i < trace.length; i += 1) {
    const sx = px(trace[i].t);
    const sy = pySpd(trace[i].speed);
    if (i === 0) ctx.moveTo(sx, sy);
    else ctx.lineTo(sx, sy);
  }
  ctx.stroke();
  ctx.restore();
  // Sink dotted line.
  ctx.save();
  ctx.strokeStyle = 'rgba(20,145,155,0.75)';
  ctx.lineWidth = 1.4;
  ctx.setLineDash([4, 4]);
  ctx.beginPath();
  for (let i = 0; i < trace.length; i += 1) {
    const sx = px(trace[i].t);
    const sy = y + h - 10 - (clamp(trace[i].sink, 0, 1000) / 1000) * (h - 24);
    if (i === 0) ctx.moveTo(sx, sy);
    else ctx.lineTo(sx, sy);
  }
  ctx.stroke();
  ctx.restore();

  // Event markers.
  const evs = trace.filter((s) => s.event);
  for (const ev of evs) {
    const sx = px(ev.t);
    ctx.strokeStyle = 'rgba(16,34,46,0.35)';
    ctx.lineWidth = 1;
    ctx.setLineDash([3, 3]);
    ctx.beginPath();
    ctx.moveTo(sx, y + 4);
    ctx.lineTo(sx, y + h - 4);
    ctx.stroke();
    ctx.setLineDash([]);
    fillRound(ctx, sx - 22, y + 6, 44, 15, 3, 'rgba(7,23,34,0.82)');
    text(ctx, ev.event.slice(0, 8), sx, y + 17, { size: 7.5, font: FONTS.mono, color: COLORS.cream2, align: 'center', weight: 'bold' });
  }
  // Touchdown diamond.
  const last = trace[trace.length - 1];
  const dx = px(last.t);
  const dy = pyAlt(last.altitude);
  drawDiamond(ctx, dx - 8, dy, 8, COLORS.red, COLORS.cream2);
  badge(ctx, 'TOUCHDOWN', dx - 70, dy - 34, 76, 18, { fill: COLORS.red, color: COLORS.cream2, size: 8, font: FONTS.mono, r: 4 });

  // Legend.
  fillRound(ctx, x + 10, y + h - 26, 250, 20, 4, 'rgba(251,244,226,0.92)');
  ctx.fillStyle = COLORS.orange;
  ctx.fillRect(x + 16, y + h - 19, 16, 4);
  text(ctx, 'ALT', x + 36, y + h - 12, { size: 8, font: FONTS.mono, color: COLORS.ink, weight: 'bold' });
  ctx.fillStyle = COLORS.red;
  ctx.fillRect(x + 70, y + h - 19, 16, 4);
  text(ctx, 'SPEED', x + 90, y + h - 12, { size: 8, font: FONTS.mono, color: COLORS.ink, weight: 'bold' });
  ctx.fillStyle = COLORS.teal2;
  ctx.fillRect(x + 132, y + h - 19, 16, 4);
  text(ctx, 'SINK', x + 152, y + h - 12, { size: 8, font: FONTS.mono, color: COLORS.ink, weight: 'bold' });
  void maxSpeed;
  void maxAlt;
  void t;
}

export function drawPauseOverlay(ctx, t, state) {
  ctx.save();
  ctx.fillStyle = 'rgba(4,12,18,0.72)';
  ctx.fillRect(0, 0, 1280, 800);
  panel(ctx, 390, 230, 500, 300, { fill: COLORS.paper, stroke: COLORS.ink, r: 12, lineWidth: 3 });
  fillRound(ctx, 390, 230, 500, 46, 12, COLORS.red);
  ctx.fillStyle = COLORS.red;
  ctx.fillRect(390, 258, 500, 18);
  text(ctx, 'PAUSED', 640, 264, { size: 30, font: FONTS.display, color: COLORS.cream2, align: 'center' });
  text(ctx, 'HAI AU 07 IS HOLDING OVER THE BAY', 640, 306, { size: 12, font: FONTS.mono, color: COLORS.ink2, align: 'center', weight: 'bold' });
  const lines = [
    'W/S PITCH · A/D ROLL · R/F THROTTLE',
    'SPACE FLARE · 1/2 DECIDE · C VIEW',
    'G GEAR · L FLAPS · B BRAKES · M CHART',
    'P RESUME · R RETRY · ESC HANGAR',
  ];
  for (let i = 0; i < lines.length; i += 1) {
    text(ctx, lines[i], 640, 344 + i * 30, { size: 14, font: FONTS.mono, color: COLORS.ink, align: 'center', weight: 'bold' });
  }
  text(ctx, `SORTIE ${state.sortieId} · SEED ${state.campaignSeed ?? 9}`, 640, 500, { size: 11, font: FONTS.mono, color: COLORS.ink2, align: 'center', weight: 'bold' });
  ctx.restore();
  void t;
}

export function drawFailOverlay(ctx, t, state, crash) {
  ctx.save();
  ctx.fillStyle = 'rgba(4,10,16,0.78)';
  ctx.fillRect(0, 0, 1280, 800);
  panel(ctx, 300, 190, 680, 400, { fill: COLORS.paper, stroke: COLORS.red, r: 12, lineWidth: 4, shadowBlur: 30 });
  fillRound(ctx, 300, 190, 680, 54, 12, COLORS.red);
  ctx.fillStyle = COLORS.red;
  ctx.fillRect(300, 226, 680, 18);
  text(ctx, crash.title || 'HAI AU 07 DOWN', 640, 228, { size: 34, font: FONTS.display, color: COLORS.cream2, align: 'center' });
  wrapText(ctx, crash.detail || 'The bay takes the boat.', 640, 286, 600, 22, { size: 16, font: FONTS.serif, color: COLORS.ink, align: 'center', weight: 'bold' });
  // Incident numbers.
  fillRound(ctx, 340, 356, 600, 70, 8, 'rgba(217,72,47,0.10)');
  strokeRound(ctx, 340, 356, 600, 70, 8, COLORS.red, 1.5);
  text(ctx, `SPEED ${crash.speedKt} KT · CRAB ${crash.crabDeg}° · BANK ${crash.bankDeg}° · FLOATS ${crash.floatL}/${crash.floatR}`, 640, 384, { size: 13, font: FONTS.mono, color: COLORS.ink, align: 'center', weight: 'bold' });
  text(ctx, `SPRAY ${crash.spray} · WATER LOOP · RECORDED IN INCIDENT LOG`, 640, 408, { size: 11, font: FONTS.mono, color: COLORS.red, align: 'center', weight: 'bold' });
  text(ctx, crash.radio || 'HANH: Mayday, mayday.', 640, 456, { size: 14, font: FONTS.mono, color: COLORS.ink2, align: 'center', weight: 'bold' });
  fillRound(ctx, 400, 500, 480, 42, 8, COLORS.ink);
  text(ctx, 'R RETRY SORTIE  ·  ESC HANGAR', 640, 527, { size: 17, font: FONTS.display, color: COLORS.cream2, align: 'center' });
  ctx.restore();
  void t;
  void state;
}

export function drawCampaignFailOverlay(ctx, t, campaign) {
  ctx.save();
  ctx.fillStyle = 'rgba(4,10,16,0.82)';
  ctx.fillRect(0, 0, 1280, 800);
  panel(ctx, 310, 210, 660, 360, { fill: COLORS.paper, stroke: COLORS.red, r: 12, lineWidth: 4 });
  fillRound(ctx, 310, 210, 660, 54, 12, COLORS.red);
  ctx.fillStyle = COLORS.red;
  ctx.fillRect(310, 246, 660, 18);
  text(ctx, 'THE WALL CAUGHT HAI AU 07', 640, 248, { size: 32, font: FONTS.display, color: COLORS.cream2, align: 'center' });
  text(ctx, `LANDFALL ${formatClock(campaign.landfallSec || 0)} · ${campaign.rescued || 0}/9 RESCUED`, 640, 306, { size: 18, font: FONTS.mono, color: COLORS.ink, align: 'center', weight: 'bold' });
  wrapText(ctx, 'Typhoon No. 9 closed the bay before the last sortie. The storm clock is unforgiving: refit in five minutes, refuel in nine, repair in eleven. Pick with your head.', 640, 344, 560, 22, { size: 15, font: FONTS.serif, color: COLORS.ink, align: 'center' });
  fillRound(ctx, 380, 470, 520, 44, 8, COLORS.ink);
  text(ctx, 'R RETRY CAMPAIGN  ·  ESC HANGAR', 640, 498, { size: 18, font: FONTS.display, color: COLORS.cream2, align: 'center' });
  ctx.restore();
  void t;
}
