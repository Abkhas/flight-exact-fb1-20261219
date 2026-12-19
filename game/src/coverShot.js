// Cover shot: full-bleed living bay, enlarged Hai Au 07, one giant priced decision plaque
// low-centre in-world, and a real-counts strip on the bottom edge. No HUD panel stacks.
import { COLORS, FONTS, TUNING } from './config.js';
import { fillRound, strokeRound, text, fitText, badge } from './drawUtils.js';
import { drawSky, drawSun, drawKarst, drawStormWall, stormFlash } from './karstWorld.js';
import { drawSea, drawTargetRing } from './seaRenderer.js';
import { drawJunk, drawLighthouse, drawRescuees } from './rescueCast.js';
import { drawFlyingBoat } from './chaseCamera.js';
import { drawRain, drawLightningWash } from './rainAndSpray.js';
import { SORTIES, FRONTS, totalStages, frontForSortie } from './sorties.js';
import { REFIT_CATALOG } from './refitCatalog.js';
import { FEATS } from './featLedger.js';
import { BINGO_FUEL } from './bingoDecision.js';
import { createSeaState, swellPhaseAt } from './seaState.js';

export const COVER_LAYOUT = {
  titleBar: { x: 0, y: 0, w: 1280, h: 68 },
  plaque: { x: 150, y: 548, w: 980, h: 190 },
  countsStrip: { x: 0, y: 756, w: 1280, h: 44 },
};

export function coverCountsLine() {
  return `${SORTIES.length} SORTIES · ${totalStages()} STAGES · ${FRONTS.length} FRONTS · ${REFIT_CATALOG.length} REFITS · ${FEATS.length} FEATS`;
}

export function coverPanelCoverage() {
  const { titleBar, plaque, countsStrip } = COVER_LAYOUT;
  const area = titleBar.w * titleBar.h + plaque.w * plaque.h + countsStrip.w * countsStrip.h;
  return area / (1280 * 800);
}

function fmtSigned(n, suffix = '') {
  const sign = n > 0 ? '+' : n < 0 ? '-' : '';
  return `${sign}${Math.abs(n).toLocaleString('en-US')}${suffix}`;
}

// Real BINGO FUEL fork: fuel left, burn per option, spare after, clock swing and ring points.
export function coverFork(state) {
  const fuelLeft = state.overrides?.fuelKg ?? Math.round(state.fuelKg || 0);
  const pendingRings = (state.rings || []).filter((r) => r.state === 'pending').length;
  const ringStake = pendingRings * TUNING.ringBonus;
  const [first, second] = BINGO_FUEL.options;
  const firstBurn = first.effects.burnKg || 0;
  const secondBurn = second.effects.burnKg || 0;
  const firstSpare = fuelLeft - firstBurn;
  const secondSpare = fuelLeft - secondBurn;
  const firstSec = first.effects.landfallBonusSec || 0;
  const secondSec = -(second.effects.landfallPenaltySec || 0);
  const firstPoints = -Math.min(first.effects.dropRings || 0, pendingRings) * TUNING.ringBonus;
  const secondPoints = pendingRings * TUNING.ringBonus;
  const spareText = (spare) => (spare > 0 ? `${spare} SPARE` : 'DRY = LOSE');
  const line = (opt, burn, spare, sec, points) => `${opt.label} — BURN ${burn}KG · ${spareText(spare)} · ${fmtSigned(sec, 'S')} · ${fmtSigned(points)}`;
  return {
    fuelLeft,
    pendingRings,
    ringStake,
    header: `BINGO FUEL · ${fuelLeft} KG LEFT · ${pendingRings} RINGS = ${ringStake.toLocaleString('en-US')}`,
    options: [
      { key: first.key, label: first.label, burnKg: firstBurn, spareKg: firstSpare, sec: firstSec, points: firstPoints, line: line(first, firstBurn, firstSpare, firstSec, firstPoints) },
      { key: second.key, label: second.label, burnKg: secondBurn, spareKg: secondSpare, sec: secondSec, points: secondPoints, line: line(second, secondBurn, secondSpare, secondSec, secondPoints) },
    ],
  };
}

function drawCoverTitle(ctx, state, sortie) {
  const { x, y, w, h } = COVER_LAYOUT.titleBar;
  const g = ctx.createLinearGradient(0, y, 0, y + h);
  g.addColorStop(0, '#0a1f2e');
  g.addColorStop(1, '#06141f');
  ctx.fillStyle = g;
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = COLORS.red;
  ctx.fillRect(x, y + h - 3, w, 3);

  // Small red wave mark.
  fillRound(ctx, 18, 14, 40, 40, 8, COLORS.red);
  ctx.save();
  ctx.strokeStyle = COLORS.cream2;
  ctx.lineWidth = 3.4;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(25, 35);
  ctx.bezierCurveTo(31, 25, 37, 43, 44, 33);
  ctx.bezierCurveTo(48, 27, 51, 36, 53, 31);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(26, 43);
  ctx.bezierCurveTo(32, 36, 38, 48, 45, 40);
  ctx.stroke();
  ctx.restore();

  fitText(ctx, 'NINTH BELL AIRLIFT', 72, 43, 640, { size: 46, font: FONTS.display, color: COLORS.cream2 });
  text(ctx, 'TYPHOON No.9 · HA LONG BAY', 74, 59, { size: 12, font: FONTS.mono, color: COLORS.amber2, weight: 'bold' });

  text(ctx, `SORTIE ${sortie.id}/9 · ${sortie.name}`, 1258, 33, { size: 23, font: FONTS.display, color: COLORS.amber, align: 'right' });
  text(ctx, 'FINAL APPROACH · 3/3 · SCORE 211450', 1258, 54, { size: 12, font: FONTS.mono, color: COLORS.cream2, align: 'right', weight: 'bold' });
  void state;
}

function drawCoverCounts(ctx) {
  const { x, y, w, h } = COVER_LAYOUT.countsStrip;
  const g = ctx.createLinearGradient(0, y, 0, y + h);
  g.addColorStop(0, '#ffc15e');
  g.addColorStop(1, '#f0a63a');
  ctx.fillStyle = g;
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = COLORS.red;
  ctx.fillRect(x, y, w, 4);
  ctx.fillStyle = 'rgba(16,34,46,0.22)';
  ctx.fillRect(x, y + h - 2, w, 2);
  fitText(ctx, coverCountsLine(), 640, y + 35, 1220, { size: 42, font: FONTS.display, color: COLORS.ink, align: 'center' });
}

function drawOptionRow(ctx, x, y, w, h, key, label, accent, fill) {
  fillRound(ctx, x, y, w, h, 9, fill);
  strokeRound(ctx, x, y, w, h, 9, accent, 2.5);
  fillRound(ctx, x + 8, y + 7, 42, 42, 8, accent);
  text(ctx, String(key), x + 29, y + 38, { size: 33, font: FONTS.display, color: COLORS.cream2, align: 'center' });
  fitText(ctx, label, x + 62, y + 38, w - 76, { size: 46, font: FONTS.display, color: COLORS.cream2 });
}

function drawCoverPlaque(ctx, state) {
  const { x, y, w, h } = COVER_LAYOUT.plaque;
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.55)';
  ctx.shadowBlur = 28;
  ctx.shadowOffsetY = 10;
  fillRound(ctx, x, y, w, h, 16, 'rgba(7,23,34,0.94)');
  ctx.restore();
  strokeRound(ctx, x, y, w, h, 16, COLORS.brass2, 4);
  strokeRound(ctx, x + 7, y + 7, w - 14, h - 14, 11, 'rgba(255,210,122,0.32)', 1.5);
  fillRound(ctx, x + 18, y + 1, w - 36, 6, 3, COLORS.red);

  // Brass corner bolts.
  for (const [bx, by] of [[x + 20, y + 20], [x + w - 20, y + 20], [x + 20, y + h - 20], [x + w - 20, y + h - 20]]) {
    ctx.fillStyle = COLORS.brass2;
    ctx.beginPath();
    ctx.arc(bx, by, 3.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(16,34,46,0.65)';
    ctx.beginPath();
    ctx.arc(bx, by, 1.3, 0, Math.PI * 2);
    ctx.fill();
  }

  const fork = coverFork(state);
  text(ctx, fork.header, x + 28, y + 44, { size: 38, font: FONTS.display, color: COLORS.amber2 });
  badge(ctx, 'DRY = LOSE', x + w - 190, y + 14, 164, 36, {
    fill: COLORS.red,
    color: COLORS.cream2,
    size: 29,
    font: FONTS.display,
    r: 7,
    stroke: '#fff3d0',
  });

  const [first, second] = fork.options;
  drawOptionRow(ctx, x + 20, y + 60, w - 40, 56, first.key, first.line, COLORS.red, 'rgba(217,72,47,0.24)');
  drawOptionRow(ctx, x + 20, y + 124, w - 40, 56, second.key, second.line, COLORS.teal2, 'rgba(20,145,155,0.24)');
}

export function drawCover(ctx, t, scene) {
  const state = scene.state;
  const sortie = scene.sortie;
  const front = frontForSortie(sortie);
  const wallNm = state.overrides?.front?.wallNm ?? 2.8;
  const storm = Math.max(0.35, Math.min(1, 1 - wallNm / 30 + 0.25));
  const flash = stormFlash(t, front.lightning);
  const scroll = (state.routeNm || 2.3) * 0.8;

  drawSky(ctx, t, { storm, flash });
  drawSun(ctx, 560, 318, 48, 0.95);
  drawKarst(ctx, t, scroll, { storm });
  drawStormWall(ctx, t, wallNm, { intensity: 0.95, label: false });

  const sea = createSeaState(sortie.swell, sortie.lane, 0.05);
  const phase = swellPhaseAt(sea, t, sortie.lane);
  drawSea(ctx, t, {
    scroll,
    storm,
    cockpit: false,
    swellPitch: phase.pitchDeg,
    lane: sortie.lane,
    flareLit: true,
    sunX: 560,
    showLaneNumber: false,
  });

  // Living bay: junks, lighthouse, waving rescuees.
  drawJunk(ctx, 215, 492, 0.78, t, { sail: '#b33a2e', crew: true });
  drawJunk(ctx, 1080, 502, 0.62, t, { sail: '#8f2f29', crew: true, flip: true });
  drawLighthouse(ctx, 1140, 430, 0.68, t, { beam: true, flash, beamDir: -1 });
  drawRescuees(ctx, 215, 474, t, { count: 2, scale: 0.78 });

  // Target ring ahead of the boat.
  drawTargetRing(ctx, 960, 292, { t, rx: 58, ry: 76, number: 11, ok: true, tilt: -0.03, showNumber: false });

  // Enlarged hero boat.
  drawFlyingBoat(ctx, 600, 366, 1.62, -10, {
    t,
    floatL: 72,
    floatR: 92,
    engineR: 74,
    controlRoll: -0.4,
    bank: -10,
  });

  drawRain(ctx, t, { gust: 32, intensity: 0.72, top: 68, bottom: 800 });
  drawLightningWash(ctx, flash * 0.8, 68, 800);

  drawCoverTitle(ctx, state, sortie);
  drawCoverPlaque(ctx, state);
  drawCoverCounts(ctx);
}
