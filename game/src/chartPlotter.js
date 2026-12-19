// Chart plotter: full M-key overlay and a compact route strip for the HUD.
import { COLORS, FONTS } from './config.js';
import { fillRound, strokeRound, text, panel, drawBar } from './drawUtils.js';
import { ringCounts } from './ringThreading.js';
import { stageInfo } from './missionGoals.js';

export function chartDistanceNm(state) {
  return Math.max(0, state.routeTotalNm - state.routeNm);
}

export function drawMiniChart(ctx, x, y, w, h, state) {
  fillRound(ctx, x, y, w, h, 6, 'rgba(7,23,34,0.78)');
  strokeRound(ctx, x, y, w, h, 6, 'rgba(185,138,62,0.6)', 1.5);
  // Route line.
  ctx.strokeStyle = 'rgba(101,224,230,0.85)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(x + 10, y + h * 0.62);
  ctx.quadraticCurveTo(x + w * 0.45, y + h * 0.28, x + w - 12, y + h * 0.5);
  ctx.stroke();
  // Plane dot.
  const f = Math.min(1, state.routeNm / Math.max(0.1, state.routeTotalNm));
  const px = x + 10 + (w - 22) * f;
  const py = y + h * 0.62 - Math.sin(f * Math.PI) * h * 0.24;
  ctx.fillStyle = COLORS.amber;
  ctx.beginPath();
  ctx.arc(px, py, 4, 0, Math.PI * 2);
  ctx.fill();
  // Lane.
  fillRound(ctx, x + w - 18, y + h * 0.36, 8, 20, 3, COLORS.red);
  text(ctx, 'CHART', x + 8, y + 14, { size: 8, font: FONTS.mono, color: COLORS.amber2, weight: 'bold' });
  text(ctx, `${chartDistanceNm(state).toFixed(1)}NM`, x + w - 8, y + 14, { size: 10, font: FONTS.mono, color: COLORS.cream, align: 'right', weight: 'bold' });
}

export function drawChartOverlay(ctx, state, sortie, t) {
  ctx.save();
  ctx.fillStyle = 'rgba(4,12,18,0.78)';
  ctx.fillRect(0, 0, 1280, 800);
  const x = 140;
  const y = 100;
  const w = 1000;
  const h = 600;
  panel(ctx, x, y, w, h, { fill: COLORS.paper, stroke: COLORS.ink, r: 12, lineWidth: 3 });
  // Header.
  fillRound(ctx, x, y, w, 54, 12, COLORS.navy);
  ctx.fillStyle = COLORS.navy;
  ctx.fillRect(x, y + 42, w, 12);
  text(ctx, 'HA LONG BAY · STORM CHART', x + 24, y + 35, { size: 24, font: FONTS.display, color: COLORS.cream2 });
  text(ctx, `SORTIE ${sortie.id}/9 · ${sortie.name} · ${sortie.front} PHASE ${sortie.phase}`, x + w - 24, y + 34, { size: 13, font: FONTS.mono, color: COLORS.amber2, align: 'right', weight: 'bold' });

  // Chart sea.
  const cx = x + 30;
  const cy = y + 80;
  const cw = w - 60;
  const ch = h - 190;
  fillRound(ctx, cx, cy, cw, ch, 8, '#d9eadf');
  strokeRound(ctx, cx, cy, cw, ch, 8, COLORS.ink2, 2);
  // Grid.
  ctx.strokeStyle = 'rgba(16,34,46,0.12)';
  ctx.lineWidth = 1;
  for (let i = 1; i < 10; i += 1) {
    ctx.beginPath();
    ctx.moveTo(cx + (cw * i) / 10, cy);
    ctx.lineTo(cx + (cw * i) / 10, cy + ch);
    ctx.stroke();
  }
  for (let i = 1; i < 6; i += 1) {
    ctx.beginPath();
    ctx.moveTo(cx, cy + (ch * i) / 6);
    ctx.lineTo(cx + cw, cy + (ch * i) / 6);
    ctx.stroke();
  }
  // Karst islands as blobs.
  const islands = [
    [200, 190, 90, 46], [330, 250, 60, 36], [560, 170, 100, 44], [760, 230, 70, 40],
    [900, 160, 90, 42], [270, 430, 110, 50], [520, 470, 70, 36], [800, 440, 100, 46],
  ];
  for (const [ix, iy, iw, ih] of islands) {
    ctx.fillStyle = '#6f9b8a';
    ctx.beginPath();
    ctx.ellipse(ix + 30, iy + 20, iw / 2, ih / 2, 0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#29404d';
    ctx.lineWidth = 1.5;
    ctx.stroke();
  }
  // Route.
  const startX = cx + 80;
  const startY = cy + ch - 80;
  const endX = cx + cw - 110;
  const endY = cy + 120;
  ctx.strokeStyle = COLORS.teal2;
  ctx.lineWidth = 4;
  ctx.setLineDash([10, 8]);
  ctx.beginPath();
  ctx.moveTo(startX, startY);
  ctx.bezierCurveTo(cx + cw * 0.35, cy + ch * 0.72, cx + cw * 0.55, cy + ch * 0.32, endX, endY);
  ctx.stroke();
  ctx.setLineDash([]);
  // Rings.
  const rings = state.rings || [];
  for (let i = 0; i < rings.length; i += 1) {
    const f = (i + 1) / (rings.length + 1);
    const pt = bezierPoint(startX, startY, cx + cw * 0.35, cy + ch * 0.72, cx + cw * 0.55, cy + ch * 0.32, endX, endY, f);
    const r = rings[i];
    ctx.fillStyle = r.state === 'threaded' ? COLORS.green2 : r.state === 'missed' || r.dropped ? COLORS.red : COLORS.amber;
    ctx.beginPath();
    ctx.arc(pt.x, pt.y, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = COLORS.ink;
    ctx.lineWidth = 1.5;
    ctx.stroke();
    if (i === rings.length - 1 || r.state === 'pending') {
      text(ctx, String(i + 1), pt.x, pt.y - 12, { size: 10, font: FONTS.mono, color: COLORS.ink, align: 'center', weight: 'bold' });
    }
  }
  // Plane.
  const f = Math.min(1, state.routeNm / Math.max(0.1, state.routeTotalNm));
  const pp = bezierPoint(startX, startY, cx + cw * 0.35, cy + ch * 0.72, cx + cw * 0.55, cy + ch * 0.32, endX, endY, f);
  ctx.fillStyle = COLORS.red;
  ctx.beginPath();
  ctx.arc(pp.x, pp.y, 11, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = COLORS.cream2;
  ctx.lineWidth = 3;
  ctx.stroke();
  text(ctx, 'HAI AU 07', pp.x + 16, pp.y + 4, { size: 11, font: FONTS.mono, color: COLORS.ink, weight: 'bold' });
  // Sea lane.
  fillRound(ctx, endX - 34, endY - 18, 68, 36, 6, 'rgba(217,72,47,0.85)');
  text(ctx, `LANE ${sortie.lane}`, endX, endY + 5, { size: 13, font: FONTS.mono, color: COLORS.cream2, align: 'center', weight: 'bold' });
  // Storm wall.
  const wallX = cx + cw - 110;
  const wg = ctx.createLinearGradient(wallX, 0, cx + cw, 0);
  wg.addColorStop(0, 'rgba(7,23,34,0)');
  wg.addColorStop(1, 'rgba(7,23,34,0.82)');
  ctx.fillStyle = wg;
  ctx.fillRect(wallX, cy, cw - (wallX - cx), ch);
  ctx.strokeStyle = COLORS.red;
  ctx.lineWidth = 3;
  ctx.setLineDash([14, 8]);
  ctx.beginPath();
  ctx.moveTo(wallX + 40, cy + 10);
  ctx.quadraticCurveTo(wallX - 10, cy + ch * 0.5, wallX + 30, cy + ch - 10);
  ctx.stroke();
  ctx.setLineDash([]);
  text(ctx, 'SQUALL WALL', wallX + 70, cy + 26, { size: 12, font: FONTS.mono, color: COLORS.cream2, weight: 'bold', stroke: 'rgba(7,23,34,0.8)', strokeWidth: 3 });
  // Legend.
  const ly = y + h - 92;
  const counts = ringCounts(state);
  const stage = stageInfo(sortie, state.ringIndex);
  text(ctx, `STAGE ${stage.number}/${stage.total} · ${stage.name}`, x + 30, ly + 6, { size: 14, font: FONTS.mono, color: COLORS.ink, weight: 'bold' });
  text(ctx, `RINGS ${counts.threaded}/${counts.total} · THREADED ${counts.threaded} · MISSED ${counts.missed} · DROPPED ${counts.dropped}`, x + 30, ly + 28, { size: 12, font: FONTS.mono, color: COLORS.ink2 });
  text(ctx, `ROUTE ${chartDistanceNm(state).toFixed(1)}NM · LANE ${sortie.lane} · SWELL ${sortie.swell.height}M/${sortie.swell.period}S`, x + 30, ly + 48, { size: 12, font: FONTS.mono, color: COLORS.ink2 });
  drawBar(ctx, x + w - 300, ly + 10, 260, 10, f, { bg: 'rgba(16,34,46,0.18)', fill: COLORS.teal2 });
  text(ctx, 'M / ESC TO CLOSE CHART', x + w - 30, ly + 48, { size: 11, font: FONTS.mono, color: COLORS.red, align: 'right', weight: 'bold' });
  ctx.restore();
  void t;
}

function bezierPoint(x0, y0, x1, y1, x2, y2, x3, y3, t) {
  const u = 1 - t;
  return {
    x: u * u * u * x0 + 3 * u * u * t * x1 + 3 * u * t * t * x2 + t * t * t * x3,
    y: u * u * u * y0 + 3 * u * u * t * y1 + 3 * u * t * t * y2 + t * t * t * y3,
  };
}
