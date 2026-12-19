// Flight HUD: top bar, front bar, goals card, speed/altitude/heading tapes, right systems panel,
// callouts, radio and decision box. All values come from state; staged shots use state.overrides.
import { COLORS, FONTS, TOPBAR_H, FRONTBAR_H, WORLD_Y } from './config.js';
import { panel, fillRound, strokeRound, text, fitText, wrapText, checkbox, drawBar, badge, formatScore6, formatClock, clamp } from './drawUtils.js';
import { ladderView, LADDER_TIERS } from './disciplineLadder.js';
import { fuelPct, rangeNm } from './fuelPlanner.js';
import { engineStatus } from './engineHealth.js';
import { stageInfo, goalsDone, goalsTotal } from './missionGoals.js';
import { ringAheadInfo, ringCounts } from './ringThreading.js';
import { gateForSortie, gateStatus } from './speedGates.js';
import { drawMiniChart } from './chartPlotter.js';
import { drawStormEyes } from './karstWorld.js';

export function ov(state, key, fallback) {
  if (state && state.overrides && state.overrides[key] !== undefined) return state.overrides[key];
  return fallback;
}

function drawLogo(ctx, x, y) {
  fillRound(ctx, x, y, 32, 32, 7, COLORS.red);
  ctx.save();
  ctx.strokeStyle = COLORS.cream2;
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x + 6, y + 19);
  ctx.bezierCurveTo(x + 11, y + 11, x + 15, y + 25, x + 20, y + 17);
  ctx.bezierCurveTo(x + 23, y + 12, x + 26, y + 20, x + 28, y + 16);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(x + 7, y + 25);
  ctx.bezierCurveTo(x + 12, y + 19, x + 16, y + 29, x + 21, y + 23);
  ctx.stroke();
  ctx.restore();
}

export function drawTopBar(ctx, state, info) {
  const { sortie, landfallSec, rescued, score, best, viewLabel, region, front, scoreOverride } = info;
  const g = ctx.createLinearGradient(0, 0, 0, TOPBAR_H);
  g.addColorStop(0, '#0a1f2e');
  g.addColorStop(1, '#06141f');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 1280, TOPBAR_H);
  ctx.fillStyle = COLORS.red;
  ctx.fillRect(0, TOPBAR_H - 3, 1280, 3);
  drawLogo(ctx, 14, 9);
  fitText(ctx, 'NINTH BELL AIRLIFT', 54, 25, 152, { size: 21, font: FONTS.display, color: COLORS.cream2 });
  text(ctx, 'TYPHOON No.9 · HA LONG BAY', 54, 39, { size: 8.5, font: FONTS.mono, color: COLORS.amber2, weight: 'bold' });

  // Sortie block.
  text(ctx, `SORTIE ${sortie.id}/9`, 215, 24, { size: 15, font: FONTS.display, color: COLORS.cream2 });
  text(ctx, sortie.name, 215, 40, { size: 12, font: FONTS.mono, color: COLORS.amber, weight: 'bold' });

  // Landfall rule.
  text(ctx, 'LANDFALL STORM IMMINENT', 372, 22, { size: 13, font: FONTS.display, color: COLORS.red2 });
  text(ctx, 'WIN 9/9 BEFORE LANDFALL · LOSE 0% / DRY / WALL CATCHES', 372, 39, { size: 7.8, font: FONTS.mono, color: 'rgba(244,230,200,0.72)', weight: 'bold' });

  // Clock.
  text(ctx, formatClock(landfallSec), 646, 34, { size: 27, font: FONTS.display, color: COLORS.amber, align: 'left' });
  text(ctx, 'LANDFALL', 648, 45, { size: 7.5, font: FONTS.mono, color: COLORS.muted, align: 'left', weight: 'bold' });

  // Rescued.
  text(ctx, `RESCUED ${rescued}/9`, 760, 25, { size: 14, font: FONTS.display, color: COLORS.cream2 });
  text(ctx, rescued >= 9 ? 'EVERYONE HOME' : 'SOULS ABOARD', 760, 40, { size: 8, font: FONTS.mono, color: rescued >= 9 ? COLORS.green : COLORS.muted, weight: 'bold' });

  // Score.
  text(ctx, `SCORE ${formatScore6(scoreOverride ?? score)}`, 872, 25, { size: 15, font: FONTS.display, color: COLORS.amber });
  text(ctx, `BEST ${formatScore6(best)}`, 872, 40, { size: 8.5, font: FONTS.mono, color: COLORS.muted, weight: 'bold' });

  // View and region pills.
  badge(ctx, viewLabel || 'CHASE VIEW', 1082, 9, 88, 18, { fill: COLORS.teal, color: COLORS.cream2, size: 9.5, font: FONTS.mono, r: 5 });
  badge(ctx, region || 'NARROWS', 1178, 9, 86, 18, { fill: COLORS.cream, color: COLORS.ink, size: 9.5, font: FONTS.mono, r: 5 });
  text(ctx, `FRONT ${front.name}`, 1082, 42, { size: 8, font: FONTS.mono, color: COLORS.amber2, weight: 'bold' });
  text(ctx, `WALL ${front.wallNm.toFixed(1)}NM`, 1264, 42, { size: 8, font: FONTS.mono, color: COLORS.red2, align: 'right', weight: 'bold' });
}

export function drawFrontBar(ctx, state, info) {
  const { front, ladder } = info;
  const y = TOPBAR_H;
  const h = FRONTBAR_H;
  const g = ctx.createLinearGradient(0, y, 0, y + h);
  g.addColorStop(0, '#0d303c');
  g.addColorStop(1, '#09222d');
  ctx.fillStyle = g;
  ctx.fillRect(0, y, 1280, h);
  ctx.fillStyle = 'rgba(185,138,62,0.45)';
  ctx.fillRect(0, y + h - 2, 1280, 2);
  text(ctx, front.name, 16, y + 23, { size: 20, font: FONTS.display, color: COLORS.cream2 });
  text(ctx, `PHASE ${front.phase}`, 158, y + 21, { size: 12, font: FONTS.mono, color: COLORS.amber, weight: 'bold' });
  text(ctx, `WALL GUST ${front.gust}KT`, 250, y + 21, { size: 12, font: FONTS.mono, color: COLORS.cream, weight: 'bold' });
  text(ctx, `WALL ${front.wallNm.toFixed(1)}NM`, 392, y + 21, { size: 12, font: FONTS.mono, color: COLORS.red2, weight: 'bold' });

  // Discipline ladder pills.
  const startX = 520;
  const pillW = 172;
  const gap = 8;
  for (let i = 0; i < LADDER_TIERS.length; i += 1) {
    const tier = LADDER_TIERS[i];
    const x = startX + i * (pillW + gap);
    const lit = i === ladder.tierIndex;
    const passed = i < ladder.tierIndex;
    fillRound(ctx, x, y + 5, pillW, 22, 5, lit ? COLORS.amber : passed ? 'rgba(49,192,184,0.28)' : 'rgba(7,23,34,0.55)');
    strokeRound(ctx, x, y + 5, pillW, 22, 5, lit ? '#fff3d0' : 'rgba(185,138,62,0.45)', lit ? 2 : 1);
    text(ctx, `${tier.name} x${tier.mult}`, x + pillW / 2, y + 21, {
      size: 11,
      font: FONTS.mono,
      color: lit ? COLORS.ink : passed ? COLORS.cream2 : 'rgba(244,230,200,0.55)',
      align: 'center',
      weight: 'bold',
    });
  }
  void state;
}

export function drawGoalsCard(ctx, state, info) {
  const { sortie, goals, stage } = info;
  const x = 14;
  const y = 94;
  const w = 178;
  const goalsList = goals || [];
  const h = 66 + goalsList.length * 25 + 12;
  panel(ctx, x, y, w, h, { fill: COLORS.paper, stroke: COLORS.ink, r: 8, lineWidth: 2 });
  fillRound(ctx, x, y, w, 24, 8, COLORS.red);
  ctx.fillStyle = COLORS.red;
  ctx.fillRect(x, y + 14, w, 10);
  text(ctx, `SORTIE ${sortie.id}/9 · STAGE ${stage.number}/${stage.total}`, x + w / 2, y + 16.5, { size: 10, font: FONTS.mono, color: COLORS.cream2, align: 'center', weight: 'bold' });
  const done = goalsList.filter((g) => g.done).length;
  text(ctx, `GOALS ${done}/${goalsList.length}`, x + 12, y + 49, { size: 21, font: FONTS.display, color: COLORS.ink });
  text(ctx, stage.name, x + w - 10, y + 47, { size: 8.5, font: FONTS.mono, color: COLORS.ink2, align: 'right', weight: 'bold' });
  ctx.strokeStyle = 'rgba(16,34,46,0.18)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(x + 10, y + 57);
  ctx.lineTo(x + w - 10, y + 57);
  ctx.stroke();
  for (let i = 0; i < goalsList.length; i += 1) {
    const g = goalsList[i];
    const gy = y + 68 + i * 25;
    checkbox(ctx, x + 12, gy, 14, g.done);
    fitText(ctx, g.label, x + 33, gy + 12, w - 44, { size: 10.5, font: FONTS.mono, color: g.done ? COLORS.ink : COLORS.ink2, weight: 'bold' });
  }
  return h;
}

export function drawSpeedTape(ctx, state, info) {
  const { speed, gate } = info;
  const x = 204;
  const y = 150;
  const w = 84;
  const h = 300;
  fillRound(ctx, x, y, w, h, 8, 'rgba(7,23,34,0.82)');
  strokeRound(ctx, x, y, w, h, 8, 'rgba(185,138,62,0.7)', 2);
  text(ctx, 'SPEED', x + w / 2, y + 16, { size: 9, font: FONTS.mono, color: COLORS.amber2, align: 'center', weight: 'bold' });
  const min = 40;
  const max = 140;
  const top = y + 28;
  const bottom = y + h - 34;
  const yFor = (v) => bottom - ((clamp(v, min, max) - min) / (max - min)) * (bottom - top);
  // Green gate band.
  const gy1 = yFor(gate.max);
  const gy2 = yFor(gate.min);
  fillRound(ctx, x + 8, gy1, 12, gy2 - gy1, 3, 'rgba(46,158,107,0.85)');
  // Ticks.
  for (let v = 40; v <= 140; v += 10) {
    const ty = yFor(v);
    const major = v % 20 === 0;
    ctx.strokeStyle = major ? 'rgba(244,230,200,0.8)' : 'rgba(244,230,200,0.4)';
    ctx.lineWidth = major ? 1.8 : 1;
    ctx.beginPath();
    ctx.moveTo(x + 24, ty);
    ctx.lineTo(x + (major ? 38 : 32), ty);
    ctx.stroke();
    if (major) text(ctx, String(v), x + 42, ty + 3, { size: 8, font: FONTS.mono, color: 'rgba(244,230,200,0.75)' });
  }
  // Current marker.
  const my = yFor(speed);
  ctx.fillStyle = COLORS.amber;
  ctx.beginPath();
  ctx.moveTo(x + 20, my);
  ctx.lineTo(x + 8, my - 6);
  ctx.lineTo(x + 8, my + 6);
  ctx.closePath();
  ctx.fill();
  // Giant number.
  text(ctx, String(Math.round(speed)), x + w / 2, y + 152, { size: 46, font: FONTS.display, color: COLORS.cream2, align: 'center', stroke: 'rgba(7,23,34,0.9)', strokeWidth: 5 });
  text(ctx, 'KT', x + w / 2, y + 172, { size: 12, font: FONTS.mono, color: COLORS.amber, align: 'center', weight: 'bold' });
  const status = info.speedStatus || gateStatus(speed, gate);
  text(ctx, status.label, x + w / 2, y + 286, { size: 9.5, font: FONTS.mono, color: status.color, align: 'center', weight: 'bold' });
  text(ctx, `GATE ${gate.min}-${gate.max}`, x + w / 2, y + 274, { size: 8, font: FONTS.mono, color: 'rgba(244,230,200,0.65)', align: 'center', weight: 'bold' });
}

export function drawAltitudeTape(ctx, state, info) {
  const { altitude } = info;
  const x = 992;
  const y = 150;
  const w = 84;
  const h = 300;
  fillRound(ctx, x, y, w, h, 8, 'rgba(7,23,34,0.82)');
  strokeRound(ctx, x, y, w, h, 8, 'rgba(185,138,62,0.7)', 2);
  text(ctx, 'ALT', x + w / 2, y + 16, { size: 9, font: FONTS.mono, color: COLORS.amber2, align: 'center', weight: 'bold' });
  const min = 0;
  const max = 2000;
  const top = y + 28;
  const bottom = y + h - 34;
  const yFor = (v) => bottom - ((clamp(v, min, max) - min) / (max - min)) * (bottom - top);
  for (let v = 0; v <= 2000; v += 200) {
    const ty = yFor(v);
    const major = v % 400 === 0;
    ctx.strokeStyle = major ? 'rgba(244,230,200,0.8)' : 'rgba(244,230,200,0.4)';
    ctx.lineWidth = major ? 1.8 : 1;
    ctx.beginPath();
    ctx.moveTo(x + w - 24, ty);
    ctx.lineTo(x + w - (major ? 38 : 32), ty);
    ctx.stroke();
    if (major) text(ctx, String(v), x + w - 42, ty + 3, { size: 8, font: FONTS.mono, color: 'rgba(244,230,200,0.75)', align: 'right' });
  }
  const my = yFor(altitude);
  ctx.fillStyle = COLORS.cyan;
  ctx.beginPath();
  ctx.moveTo(x + w - 20, my);
  ctx.lineTo(x + w - 8, my - 6);
  ctx.lineTo(x + w - 8, my + 6);
  ctx.closePath();
  ctx.fill();
  text(ctx, String(Math.round(altitude)), x + w / 2, y + 152, { size: 46, font: FONTS.display, color: COLORS.cream2, align: 'center', stroke: 'rgba(7,23,34,0.9)', strokeWidth: 5 });
  text(ctx, 'FT', x + w / 2, y + 172, { size: 12, font: FONTS.mono, color: COLORS.cyan, align: 'center', weight: 'bold' });
  text(ctx, `SINK ${Math.round(Math.abs(info.sink))}`, x + w / 2, y + 274, { size: 8, font: FONTS.mono, color: 'rgba(244,230,200,0.65)', align: 'center', weight: 'bold' });
  text(ctx, 'FPM', x + w / 2, y + 286, { size: 8, font: FONTS.mono, color: 'rgba(244,230,200,0.5)', align: 'center', weight: 'bold' });
}

export function drawHeadingTape(ctx, state, info) {
  const { heading } = info;
  const x = 500;
  const y = 86;
  const w = 280;
  const h = 32;
  fillRound(ctx, x, y, w, h, 7, 'rgba(7,23,34,0.82)');
  strokeRound(ctx, x, y, w, h, 7, 'rgba(185,138,62,0.7)', 2);
  const center = x + w / 2;
  ctx.save();
  ctx.beginPath();
  ctx.rect(x + 4, y + 2, w - 8, h - 4);
  ctx.clip();
  for (let d = -50; d <= 50; d += 10) {
    const val = ((heading + d) % 360 + 360) % 360;
    const px = center + d * 2.6;
    const major = Math.round(val / 10) % 3 === 0;
    ctx.strokeStyle = major ? 'rgba(255,210,122,0.9)' : 'rgba(244,230,200,0.45)';
    ctx.lineWidth = major ? 1.8 : 1;
    ctx.beginPath();
    ctx.moveTo(px, y + 4);
    ctx.lineTo(px, y + (major ? 12 : 8));
    ctx.stroke();
    if (major) text(ctx, String(Math.round(val)).padStart(3, '0'), px, y + 22, { size: 8, font: FONTS.mono, color: 'rgba(244,230,200,0.8)', align: 'center' });
  }
  ctx.restore();
  // Center bug.
  ctx.fillStyle = COLORS.amber;
  ctx.beginPath();
  ctx.moveTo(center, y + h - 2);
  ctx.lineTo(center - 6, y + h - 10);
  ctx.lineTo(center + 6, y + h - 10);
  ctx.closePath();
  ctx.fill();
  fillRound(ctx, center - 34, y + 2, 68, 20, 5, 'rgba(7,23,34,0.92)');
  strokeRound(ctx, center - 34, y + 2, 68, 20, 5, COLORS.amber, 1.5);
  text(ctx, `${Math.round(heading)}°`, center, y + 17, { size: 15, font: FONTS.display, color: COLORS.amber2, align: 'center' });
  text(ctx, 'HDG', x + 10, y + 21, { size: 8, font: FONTS.mono, color: COLORS.muted, weight: 'bold' });
}

function drawDamageDiagram(ctx, x, y, w, h, info) {
  const cx = x + w / 2;
  const cy = y + h / 2;
  // Mini top-view boat.
  ctx.save();
  ctx.strokeStyle = COLORS.ink;
  ctx.lineWidth = 2;
  // Fuselage.
  ctx.beginPath();
  ctx.moveTo(cx, cy - 24);
  ctx.quadraticCurveTo(cx + 10, cy - 8, cx + 8, cy + 22);
  ctx.quadraticCurveTo(cx, cy + 28, cx - 8, cy + 22);
  ctx.quadraticCurveTo(cx - 10, cy - 8, cx, cy - 24);
  ctx.closePath();
  ctx.fillStyle = '#f4e6c8';
  ctx.fill();
  ctx.stroke();
  // Wings.
  ctx.beginPath();
  ctx.moveTo(cx - 62, cy - 2);
  ctx.lineTo(cx + 62, cy - 2);
  ctx.lineTo(cx + 56, cy + 8);
  ctx.lineTo(cx - 56, cy + 8);
  ctx.closePath();
  ctx.fillStyle = '#f4e6c8';
  ctx.fill();
  ctx.stroke();
  // Left float.
  const flColor = info.floatL < 50 ? COLORS.red : info.floatL < 75 ? COLORS.amber : COLORS.teal2;
  fillRound(ctx, cx - 42, cy + 18, 26, 9, 4, flColor);
  strokeRound(ctx, cx - 42, cy + 18, 26, 9, 4, COLORS.ink, 1.5);
  // Right float.
  const frColor = info.floatR < 50 ? COLORS.red : info.floatR < 75 ? COLORS.amber : COLORS.teal2;
  fillRound(ctx, cx + 16, cy + 18, 26, 9, 4, frColor);
  strokeRound(ctx, cx + 16, cy + 18, 26, 9, 4, COLORS.ink, 1.5);
  // Engines.
  const erColor = info.engineR < 60 ? COLORS.red : info.engineR < 80 ? COLORS.amber : COLORS.green2;
  fillRound(ctx, cx + 28, cy - 10, 14, 12, 4, erColor);
  strokeRound(ctx, cx + 28, cy - 10, 14, 12, 4, COLORS.ink, 1.5);
  fillRound(ctx, cx - 42, cy - 10, 14, 12, 4, COLORS.green2);
  strokeRound(ctx, cx - 42, cy - 10, 14, 12, 4, COLORS.ink, 1.5);
  // Tail.
  ctx.beginPath();
  ctx.moveTo(cx - 16, cy + 22);
  ctx.lineTo(cx + 16, cy + 22);
  ctx.stroke();
  ctx.restore();
}

export function drawRightPanel(ctx, state, info) {
  const { airframe, floatL, floatR, engineR, fuelPctVal, fuelKg, range, decision, refitsUsed, refitsTotal, stormEyes, sink } = info;
  const x = 1080;
  const y = 94;
  const w = 186;
  const h = 372;
  panel(ctx, x, y, w, h, { fill: COLORS.paper, stroke: COLORS.ink, r: 8, lineWidth: 2 });
  // Airframe header.
  fillRound(ctx, x, y, w, 26, 8, COLORS.navy);
  ctx.fillStyle = COLORS.navy;
  ctx.fillRect(x, y + 14, w, 12);
  text(ctx, `AIRFRAME ${airframe}%`, x + 10, y + 18, { size: 15, font: FONTS.display, color: COLORS.cream2 });
  text(ctx, 'HAI AU 07', x + w - 10, y + 17, { size: 8, font: FONTS.mono, color: COLORS.amber2, align: 'right', weight: 'bold' });
  // Diagram.
  drawDamageDiagram(ctx, x + 8, y + 32, w - 16, 64, { floatL, floatR, engineR });
  // Labels.
  text(ctx, `LEFT FLOAT ${floatL}%`, x + 12, y + 108, { size: 9.5, font: FONTS.mono, color: floatL < 50 ? COLORS.red : COLORS.ink, weight: 'bold' });
  text(ctx, `RIGHT ENGINE ${engineR}%`, x + 12, y + 121, { size: 9.5, font: FONTS.mono, color: engineR < 80 ? COLORS.red : COLORS.ink, weight: 'bold' });
  // Divider.
  ctx.strokeStyle = 'rgba(16,34,46,0.2)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(x + 10, y + 130);
  ctx.lineTo(x + w - 10, y + 130);
  ctx.stroke();
  // Fuel.
  text(ctx, `FUEL ${fuelPctVal}%`, x + 12, y + 152, { size: 15, font: FONTS.display, color: fuelPctVal <= 20 ? COLORS.red : COLORS.ink });
  text(ctx, `${fuelKg}KG`, x + w - 12, y + 152, { size: 13, font: FONTS.mono, color: COLORS.ink, align: 'right', weight: 'bold' });
  drawBar(ctx, x + 12, y + 160, w - 24, 8, fuelPctVal / 100, { bg: 'rgba(16,34,46,0.16)', fill: fuelPctVal <= 20 ? COLORS.red : COLORS.amber });
  text(ctx, `RANGE ${range}NM`, x + 12, y + 182, { size: 10, font: FONTS.mono, color: COLORS.ink2, weight: 'bold' });
  ctx.beginPath();
  ctx.moveTo(x + 10, y + 192);
  ctx.lineTo(x + w - 10, y + 192);
  ctx.stroke();
  // Decision.
  text(ctx, 'DECISION', x + 12, y + 208, { size: 9, font: FONTS.mono, color: COLORS.red, weight: 'bold' });
  text(ctx, decision.title, x + 12, y + 226, { size: 16, font: FONTS.display, color: COLORS.ink });
  if (decision.subtitle) {
    text(ctx, decision.subtitle, x + w - 12, y + 224, { size: 8.5, font: FONTS.mono, color: COLORS.red, align: 'right', weight: 'bold' });
  }
  for (let i = 0; i < decision.options.length; i += 1) {
    const o = decision.options[i];
    const oy = y + 236 + i * 34;
    fillRound(ctx, x + 10, oy, w - 20, 29, 5, i === 0 ? 'rgba(217,72,47,0.12)' : 'rgba(20,145,155,0.12)');
    strokeRound(ctx, x + 10, oy, w - 20, 29, 5, i === 0 ? 'rgba(217,72,47,0.55)' : 'rgba(20,145,155,0.55)', 1.2);
    fillRound(ctx, x + 14, oy + 5, 18, 18, 4, i === 0 ? COLORS.red : COLORS.teal2);
    text(ctx, String(o.key), x + 23, oy + 19, { size: 12, font: FONTS.mono, color: COLORS.cream2, align: 'center', weight: 'bold' });
    text(ctx, o.label, x + 38, oy + 13, { size: 11, font: FONTS.mono, color: COLORS.ink, weight: 'bold' });
    text(ctx, o.price, x + 38, oy + 25, { size: 9, font: FONTS.mono, color: COLORS.ink2, weight: 'bold' });
  }
  ctx.beginPath();
  ctx.moveTo(x + 10, y + 308);
  ctx.lineTo(x + w - 10, y + 308);
  ctx.stroke();
  // Refits and storm eyes.
  text(ctx, `REFITS ${refitsUsed}/${refitsTotal}`, x + 12, y + 326, { size: 11, font: FONTS.mono, color: COLORS.ink, weight: 'bold' });
  text(ctx, `STORM EYES ${stormEyes}/6`, x + 12, y + 344, { size: 11, font: FONTS.mono, color: COLORS.ink, weight: 'bold' });
  drawStormEyes(ctx, x + 18, y + 358, stormEyes);
  text(ctx, `SINK ${Math.round(Math.abs(sink))} FPM`, x + w - 12, y + 326, { size: 9, font: FONTS.mono, color: COLORS.ink2, align: 'right', weight: 'bold' });
  text(ctx, '10HZ REC', x + w - 12, y + 344, { size: 8, font: FONTS.mono, color: COLORS.teal2, align: 'right', weight: 'bold' });
}

export function drawRadioBox(ctx, textStr, opts = {}) {
  const x = opts.x ?? 300;
  const y = opts.y ?? 516;
  const w = opts.w ?? 300;
  const h = opts.h ?? 68;
  fillRound(ctx, x, y, w, h, 8, 'rgba(7,23,34,0.88)');
  strokeRound(ctx, x, y, w, h, 8, 'rgba(185,138,62,0.75)', 2);
  fillRound(ctx, x + 8, y + 8, 30, 20, 4, COLORS.red);
  text(ctx, 'RADIO', x + 23, y + 22, { size: 8, font: FONTS.mono, color: COLORS.cream2, align: 'center', weight: 'bold' });
  text(ctx, 'HANH · CUA VAN', x + 46, y + 22, { size: 9, font: FONTS.mono, color: COLORS.amber2, weight: 'bold' });
  wrapText(ctx, textStr, x + 12, y + 40, w - 24, 13, { size: 10.5, font: FONTS.sans, color: COLORS.cream2, weight: 'bold' });
}

export function drawCallouts(ctx, state, info) {
  const { callout, ringInfo, ringGate, ringRemainingM, ringStatus, runwayLabel, runwaySub, stability, centerAlert, checklist, cleanTurn, ringBonus, downdraught, sink } = info;
  const t = state.t || 0;

  // Giant ladder callout.
  if (callout) {
    ctx.save();
    ctx.translate(640, 158);
    ctx.rotate(-0.025);
    text(ctx, `${callout.name}! ×${callout.mult}`, 0, 0, { size: 48, font: FONTS.display, color: COLORS.amber2, align: 'center', stroke: 'rgba(7,23,34,0.92)', strokeWidth: 8 });
    text(ctx, 'DISCIPLINE LADDER', 0, 20, { size: 10, font: FONTS.mono, color: COLORS.cream2, align: 'center', weight: 'bold', stroke: 'rgba(7,23,34,0.8)', strokeWidth: 3 });
    ctx.restore();
  }

  // Clean turn card.
  if (cleanTurn) {
    const cx = 330;
    const cy = 218;
    panel(ctx, cx, cy, 150, 58, { fill: COLORS.paper, stroke: COLORS.teal2, r: 8, lineWidth: 2 });
    text(ctx, 'CLEAN TURN', cx + 12, cy + 20, { size: 11, font: FONTS.mono, color: COLORS.teal2, weight: 'bold' });
    text(ctx, `${cleanTurn}°`, cx + 12, cy + 48, { size: 28, font: FONTS.display, color: COLORS.ink });
    ctx.strokeStyle = COLORS.green2;
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(cx + 96, cy + 32);
    ctx.lineTo(cx + 108, cy + 44);
    ctx.lineTo(cx + 132, cy + 16);
    ctx.stroke();
  }

  // Ring bonus.
  if (ringBonus) {
    text(ctx, ringBonus, 760, 236, { size: 24, font: FONTS.display, color: COLORS.amber2, align: 'center', stroke: 'rgba(7,23,34,0.92)', strokeWidth: 6 });
  }

  // Target ring info card.
  if (ringInfo) {
    const rx = 818;
    const ry = 280;
    const rw = 158;
    const rh = 78;
    fillRound(ctx, rx, ry, rw, rh, 8, 'rgba(7,23,34,0.86)');
    strokeRound(ctx, rx, ry, rw, rh, 8, 'rgba(255,210,122,0.8)', 2);
    text(ctx, `TARGET RING ${ringInfo.number}/${ringInfo.total}`, rx + 10, ry + 18, { size: 11, font: FONTS.mono, color: COLORS.amber2, weight: 'bold' });
    text(ctx, `GATE ${ringGate.min}-${ringGate.max}KT · ${ringRemainingM}M`, rx + 10, ry + 36, { size: 10, font: FONTS.mono, color: COLORS.cream2, weight: 'bold' });
    text(ctx, ringStatus.label, rx + 10, ry + 58, { size: 17, font: FONTS.display, color: ringStatus.color });
    text(ctx, `RING ${ringInfo.number}`, rx + rw - 10, ry + 58, { size: 10, font: FONTS.mono, color: COLORS.muted, align: 'right', weight: 'bold' });
    // Connector line to ring.
    ctx.strokeStyle = 'rgba(255,210,122,0.55)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(rx, ry + 42);
    ctx.lineTo(rx - 26, ry + 42);
    ctx.stroke();
  }

  const hasDowndraught = Boolean(downdraught && Math.abs(downdraught) > 60);
  // Stability pill. With a downdraught badge the stack sits a little higher to leave room for it.
  if (stability) {
    const sx = 640;
    const sy = hasDowndraught ? 424 : 438;
    fillRound(ctx, sx - 74, sy, 148, 22, 6, stability.stable ? 'rgba(46,158,107,0.92)' : 'rgba(217,72,47,0.94)');
    text(ctx, `${stability.label} · ${stability.score}%`, sx, sy + 16, { size: 11, font: FONTS.mono, color: COLORS.cream2, align: 'center', weight: 'bold' });
  }

  // Runway / sea lane info.
  if (runwayLabel) {
    text(ctx, runwayLabel, 640, hasDowndraught ? 466 : 482, { size: 21, font: FONTS.display, color: COLORS.cream2, align: 'center', stroke: 'rgba(7,23,34,0.9)', strokeWidth: 6 });
  }
  if (runwaySub) {
    text(ctx, runwaySub, 640, hasDowndraught ? 482 : 497, { size: 11, font: FONTS.mono, color: COLORS.amber2, align: 'center', weight: 'bold', stroke: 'rgba(7,23,34,0.85)', strokeWidth: 4 });
  }

  // Downdraught warning.
  if (hasDowndraught) {
    fillRound(ctx, 520, 488, 240, 20, 6, 'rgba(217,72,47,0.92)');
    text(ctx, `DOWNDRAUGHT -${Math.round(Math.abs(downdraught))} FPM`, 640, 502, { size: 11, font: FONTS.mono, color: COLORS.cream2, align: 'center', weight: 'bold' });
  }

  // Center alert (GO AROUND?).
  if (centerAlert) {
    ctx.save();
    const blink = 0.75 + 0.25 * Math.sin(t * 8);
    fillRound(ctx, 430, 186, 420, 48, 8, `rgba(217,72,47,${0.92 * blink})`);
    strokeRound(ctx, 430, 186, 420, 48, 8, '#fff3d0', 2);
    text(ctx, centerAlert.title, 640, 207, { size: 21, font: FONTS.display, color: COLORS.cream2, align: 'center' });
    text(ctx, centerAlert.sub, 640, 225, { size: 11, font: FONTS.mono, color: '#ffe2a8', align: 'center', weight: 'bold' });
    ctx.restore();
  }

  // Water landing checklist.
  if (checklist) {
    const cx = 300;
    const cy = 292;
    const cw = 160;
    const ch = 34 + checklist.length * 22;
    panel(ctx, cx, cy, cw, ch, { fill: COLORS.paper, stroke: COLORS.ink, r: 8, lineWidth: 2 });
    fillRound(ctx, cx, cy, cw, 24, 8, COLORS.teal);
    ctx.fillStyle = COLORS.teal;
    ctx.fillRect(cx, cy + 14, cw, 10);
    text(ctx, 'WATER LANDING', cx + cw / 2, cy + 17, { size: 11, font: FONTS.mono, color: COLORS.cream2, align: 'center', weight: 'bold' });
    for (let i = 0; i < checklist.length; i += 1) {
      const item = checklist[i];
      checkbox(ctx, cx + 10, cy + 32 + i * 22, 13, item.done);
      text(ctx, item.label, cx + 30, cy + 43 + i * 22, { size: 10.5, font: FONTS.mono, color: COLORS.ink, weight: 'bold' });
    }
  }
  void sink;
}

export function drawChartStrip(ctx, state, info) {
  const { chartNm } = info;
  text(ctx, `CHART ${chartNm.toFixed(1)}NM`, 246, 468, { size: 11, font: FONTS.mono, color: COLORS.amber2, align: 'center', weight: 'bold' });
  drawMiniChart(ctx, 204, 476, 84, 54, state);
}

export function buildHudInfo(state, campaign, sortie) {
  const stage = ov(state, 'stage', null) || stageInfo(sortie, state.ringIndex || 0);
  const ladder = ov(state, 'ladder', null) || ladderView(state);
  const gate = gateForSortie(sortie.id, state.upgrades || {}).ring;
  const landingGate = gateForSortie(sortie.id, state.upgrades || {}).landing;
  const speed = ov(state, 'speed', state.speed);
  const altitude = ov(state, 'altitude', state.altitude);
  const heading = ov(state, 'heading', state.heading);
  const sink = ov(state, 'sink', state.sinkFpm || 0);
  const fuelKg = ov(state, 'fuelKg', Math.round(state.fuelKg || 0));
  const fuelPctVal = ov(state, 'fuelPct', state.fuelPctOverride ?? fuelPct(state.fuelKg || 0, state.tankKg || 900));
  const range = ov(state, 'rangeNm', Number(rangeNm(fuelKg).toFixed(1)));
  const engine = engineStatus(state);
  const goals = ov(state, 'goals', null) || state.goals || [];
  const ringInfo = ov(state, 'ringInfo', null) || ringAheadInfo(state);
  const ringGate = ov(state, 'ringGate', null) || gate;
  const ringRemainingM = ov(state, 'ringRemainingM', ringInfo ? ringInfo.remainingM : 0);
  const ringStatus = ov(state, 'ringStatus', null) || gateStatus(speed, ringGate);
  const speedStatus = ov(state, 'speedStatus', null) || gateStatus(speed, gate);
  const front = ov(state, 'front', null) || {
    name: sortie.front,
    phase: sortie.phase,
    gust: sortie.gust,
    wallNm: Math.max(0.1, ((ov(state, 'landfallSec', campaign?.landfallSec ?? 3600)) / 60) * 0.6),
  };
  const decision = ov(state, 'decision', null) || state.decision || {
    id: 'bingo',
    title: 'BINGO FUEL',
    options: [
      { key: 1, label: 'STRAIGHT IN', price: 'BURN 38KG' },
      { key: 2, label: 'PRESS ON', price: 'BURN 43KG' },
    ],
  };
  // Normalize decision options for panel. BINGO FUEL spare is fuel left minus the option's burn.
  const decisionFuel = decision.meta?.fuelKg ?? fuelKg;
  const decisionView = {
    title: decision.title || 'BINGO FUEL',
    subtitle: decision.subtitle || (decision.id === 'goAround' ? `SINKING ${Math.round(ov(state, 'sink', state.sinkFpm || 0))} FPM` : ''),
    options: (decision.options || []).map((o) => {
      let price = o.price || o.detail || '';
      if (decision.id === 'bingo' && o.effects?.burnKg != null) {
        const spare = Math.max(0, Math.round(decisionFuel) - o.effects.burnKg);
        price = `BURN ${o.effects.burnKg}KG · ${spare} SPARE`;
      }
      return { key: o.key, label: o.label, price };
    }),
  };
  const airframe = ov(state, 'airframe', state.airframe ?? 100);
  const floatL = ov(state, 'floatL', Math.round(state.floatL ?? 100));
  const floatR = ov(state, 'floatR', Math.round(state.floatR ?? 100));
  const engineR = ov(state, 'engineR', Math.round(state.engineR ?? 100));
  const refitsUsed = ov(state, 'refitsUsed', campaign?.refitsUsed ?? 0);
  const refitsTotal = ov(state, 'refitsTotal', 18);
  const stormEyes = ov(state, 'stormEyes', campaign?.feats?.stormEyes ?? 0);
  const stability = ov(state, 'stability', null) || state.stability || { label: 'STABLE', score: 82, stable: true };
  const radio = ov(state, 'radio', state.radio?.text || 'HANH: Hai Au 07, Cua Van. Lane is yours.');
  const runwayLabel = ov(state, 'runwayLabel', `RUNWAY ${sortie.lane} · ${Math.max(0, state.routeTotalNm - state.routeNm).toFixed(1)}NM`);
  const runwaySub = ov(state, 'runwaySub', 'ON GLIDESLOPE · XWIND 12 · HEAD 15');
  const chartNm = ov(state, 'chartNm', Math.max(0, state.routeTotalNm - state.routeNm));
  const landfallSec = ov(state, 'landfallSec', campaign?.landfallSec ?? 3600);
  const rescued = ov(state, 'rescued', campaign?.rescued ?? 0);
  const score = ov(state, 'score', campaign?.score ?? 0);
  const best = ov(state, 'best', campaign?.best ?? 0);
  const viewLabel = ov(state, 'viewLabel', state.view === 'cockpit' ? 'COCKPIT VIEW' : 'CHASE VIEW');
  const region = ov(state, 'region', stage.name || 'NARROWS');
  return {
    sortie,
    front,
    ladder,
    stage,
    goals,
    gate,
    landingGate,
    speed,
    altitude,
    heading,
    sink,
    fuelKg,
    fuelPctVal,
    range,
    engine,
    ringInfo,
    ringGate,
    ringRemainingM,
    ringStatus,
    speedStatus,
    decision: decisionView,
    airframe,
    floatL,
    floatR,
    engineR,
    refitsUsed,
    refitsTotal,
    stormEyes,
    stability,
    radio,
    runwayLabel,
    runwaySub,
    chartNm,
    landfallSec,
    rescued,
    score,
    scoreOverride: ov(state, 'scoreOverride', null),
    best,
    viewLabel,
    region,
    callout: ov(state, 'callout', null),
    cleanTurn: ov(state, 'cleanTurn', state.turn?.clean ? Math.round(state.turn.lastCleanBank || 25) : null),
    ringBonus: ov(state, 'ringBonus', null),
    downdraught: ov(state, 'downdraught', state.downdraught || 0),
    centerAlert: ov(state, 'centerAlert', null),
    checklist: ov(state, 'checklist', null),
  };
}

export function drawFlightHud(ctx, state, campaign, sortie) {
  const info = buildHudInfo(state, campaign, sortie);
  drawTopBar(ctx, state, info);
  drawFrontBar(ctx, state, info);
  drawGoalsCard(ctx, state, info);
  drawSpeedTape(ctx, state, info);
  drawAltitudeTape(ctx, state, info);
  drawHeadingTape(ctx, state, info);
  drawRightPanel(ctx, state, info);
  drawChartStrip(ctx, state, info);
  drawRadioBox(ctx, info.radio);
  drawCallouts(ctx, state, info);
  return info;
}
