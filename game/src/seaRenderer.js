// Teal sea, swell bands, whitecaps, sun reflection, sea lane / runway lights, PAPI and target rings.
import { COLORS, FONTS } from './config.js';
import { clamp, fillRound, strokeRound, text, drawBar } from './drawUtils.js';
import { HORIZON_Y } from './karstWorld.js';

export function drawSea(ctx, t, opts = {}) {
  const { scroll = 0, storm = 0.7, cockpit = false, swellPitch = 0, lane = 27, flareLit = false, sunX = 560, showLaneNumber = true } = opts;
  const top = HORIZON_Y + 2;
  const g = ctx.createLinearGradient(0, top, 0, 800);
  g.addColorStop(0, '#1a6b77');
  g.addColorStop(0.22, '#0f6a78');
  g.addColorStop(0.55, '#0a5366');
  g.addColorStop(1, '#062f42');
  ctx.fillStyle = g;
  ctx.fillRect(0, top, 1280, 800 - top);

  // Dark storm water on the right.
  const sg = ctx.createLinearGradient(760, top, 1280, 0);
  sg.addColorStop(0, 'rgba(4,18,30,0)');
  sg.addColorStop(1, `rgba(4,18,30,${0.32 + storm * 0.25})`);
  ctx.fillStyle = sg;
  ctx.fillRect(760, top, 520, 800 - top);

  // Sun reflection column.
  const refl = ctx.createLinearGradient(sunX, top, sunX, top + 250);
  refl.addColorStop(0, 'rgba(255,190,110,0.55)');
  refl.addColorStop(0.5, 'rgba(255,150,80,0.22)');
  refl.addColorStop(1, 'rgba(255,150,80,0)');
  ctx.fillStyle = refl;
  ctx.beginPath();
  ctx.moveTo(sunX - 22, top);
  ctx.lineTo(sunX + 22, top);
  ctx.lineTo(sunX + 110, top + 250);
  ctx.lineTo(sunX - 110, top + 250);
  ctx.closePath();
  ctx.fill();

  // Moving swell bands.
  const rows = 26;
  for (let i = 0; i < rows; i += 1) {
    const f = i / (rows - 1);
    const y = top + 8 + f * f * 250;
    const amp = 1.5 + f * 5.5;
    const speed = 0.55 + f * 0.9;
    const phase = t * speed + i * 0.7 + scroll * 0.4;
    ctx.save();
    ctx.globalAlpha = 0.16 + f * 0.26;
    ctx.strokeStyle = i % 3 === 0 ? '#8be6df' : '#2bb7b6';
    ctx.lineWidth = 1 + f * 2.4;
    ctx.beginPath();
    for (let x = -20; x <= 1300; x += 24) {
      const yy = y + Math.sin(x * 0.018 + phase) * amp + Math.sin(x * 0.007 - phase * 0.6) * amp * 0.6;
      if (x === -20) ctx.moveTo(x, yy);
      else ctx.lineTo(x, yy);
    }
    ctx.stroke();
    ctx.restore();
  }

  // Whitecaps.
  const caps = [
    [120, 430, 0.9], [310, 470, 1.1], [470, 405, 0.8], [860, 440, 1.0], [1030, 485, 1.2],
    [700, 520, 1.3], [220, 545, 1.4], [930, 555, 1.5], [1140, 420, 0.8], [390, 510, 1.1],
  ];
  for (let i = 0; i < caps.length; i += 1) {
    const [x, y, s] = caps[i];
    const bob = Math.sin(t * 1.1 + i * 1.8) * 4;
    const drift = ((t * 12 + i * 31 + scroll * 20) % 180) - 90;
    ctx.save();
    ctx.globalAlpha = 0.55 + 0.2 * Math.sin(t * 1.7 + i);
    ctx.strokeStyle = '#e9fff8';
    ctx.lineWidth = 2.2 * s;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x + drift - 18 * s, y + bob);
    ctx.quadraticCurveTo(x + drift, y + bob - 8 * s, x + drift + 22 * s, y + bob);
    ctx.stroke();
    ctx.restore();
  }

  // Horizon haze.
  const hz = ctx.createLinearGradient(0, top - 6, 0, top + 26);
  hz.addColorStop(0, 'rgba(255,180,110,0.22)');
  hz.addColorStop(1, 'rgba(255,180,110,0)');
  ctx.fillStyle = hz;
  ctx.fillRect(0, top - 6, 1280, 32);

  // Lane / runway and lights.
  drawSeaSwell(ctx, t, { lane, swellPitch, flareLit, cockpit, showLaneNumber });
  return top;
}

export function drawSeaSwell(ctx, t, opts = {}) {
  const { lane = 27, swellPitch = 0, flareLit = false, cockpit = false, showLaneNumber = true } = opts;
  const cx = cockpit ? 640 : 720;
  const topY = HORIZON_Y + 6;
  const bottomY = 556;
  const topHalf = 14;
  const bottomHalf = 150;

  // Sea lane strip.
  ctx.save();
  const laneGrad = ctx.createLinearGradient(0, topY, 0, bottomY);
  laneGrad.addColorStop(0, 'rgba(255,200,120,0.08)');
  laneGrad.addColorStop(0.55, 'rgba(20,145,155,0.22)');
  laneGrad.addColorStop(1, 'rgba(255,190,110,0.30)');
  ctx.fillStyle = laneGrad;
  ctx.beginPath();
  ctx.moveTo(cx - topHalf, topY);
  ctx.lineTo(cx + topHalf, topY);
  ctx.lineTo(cx + bottomHalf, bottomY);
  ctx.lineTo(cx - bottomHalf, bottomY);
  ctx.closePath();
  ctx.fill();

  // Dashed lane edges.
  ctx.strokeStyle = 'rgba(255,236,190,0.75)';
  ctx.lineWidth = 2;
  ctx.setLineDash([10, 8]);
  ctx.beginPath();
  ctx.moveTo(cx - topHalf, topY);
  ctx.lineTo(cx - bottomHalf, bottomY);
  ctx.moveTo(cx + topHalf, topY);
  ctx.lineTo(cx + bottomHalf, bottomY);
  ctx.stroke();
  ctx.setLineDash([]);

  // Centreline ticks.
  ctx.strokeStyle = 'rgba(255,236,190,0.5)';
  ctx.lineWidth = 1.5;
  for (let i = 1; i < 9; i += 1) {
    const f = i / 9;
    const y = topY + (bottomY - topY) * f * f;
    const half = topHalf + (bottomHalf - topHalf) * f * f;
    const w = 4 + f * 14;
    ctx.beginPath();
    ctx.moveTo(cx - w, y);
    ctx.lineTo(cx + w, y);
    ctx.stroke();
    void half;
  }

  // Runway number on the water.
  if (showLaneNumber) {
    const numY = bottomY - 22;
    text(ctx, String(lane), cx, numY, { size: 34, font: FONTS.display, color: 'rgba(255,242,210,0.88)', align: 'center', stroke: 'rgba(7,23,34,0.5)', strokeWidth: 4 });
  }

  // Lane lights down both edges, pitched with the swell.
  const lightCount = 11;
  for (let i = 0; i < lightCount; i += 1) {
    const f = i / (lightCount - 1);
    const y = topY + (bottomY - topY) * f * f;
    const half = topHalf + (bottomHalf - topHalf) * f * f;
    for (const side of [-1, 1]) {
      const lx = cx + side * (half + 8 + f * 10);
      const ly = y + Math.sin(t * 1.4 + i * 0.9 + side) * (1 + f * 2) + swellPitch * 0.35 * f;
      const pulse = 0.72 + 0.28 * Math.sin(t * 3 + i * 1.2 + side * 1.7);
      const color = side < 0 ? '#ffcf6a' : '#7df0e8';
      ctx.save();
      ctx.globalAlpha = pulse;
      ctx.shadowColor = color;
      ctx.shadowBlur = 10 + f * 8;
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc(lx, ly, 2.6 + f * 2.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      // Reflection streak.
      ctx.save();
      ctx.globalAlpha = 0.22 * pulse;
      ctx.strokeStyle = color;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(lx, ly + 4);
      ctx.lineTo(lx, ly + 12 + f * 14);
      ctx.stroke();
      ctx.restore();
    }
  }

  // PAPI lights on the left of the lane.
  const papiX = cx - 70;
  const papiY = HORIZON_Y + 78;
  for (let i = 0; i < 4; i += 1) {
    const px = papiX - i * 13;
    const py = papiY + i * 3;
    const red = i < 2;
    ctx.save();
    ctx.shadowColor = red ? '#ff5d4a' : '#fff4d0';
    ctx.shadowBlur = 10;
    ctx.fillStyle = red ? '#ff5d4a' : '#fff4d0';
    ctx.beginPath();
    ctx.arc(px, py, 3.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  ctx.save();
  ctx.globalAlpha = 0.75;
  text(ctx, 'PAPI', papiX - 66, papiY + 18, { size: 8, font: FONTS.mono, color: '#ffe2a8', weight: 'bold' });
  ctx.restore();

  // Flare path when lit.
  if (flareLit) {
    for (let i = 0; i < 6; i += 1) {
      const f = 0.12 + i * 0.15;
      const y = topY + (bottomY - topY) * f * f;
      const half = topHalf + (bottomHalf - topHalf) * f * f;
      for (const side of [-1, 1]) {
        const fx = cx + side * (half * 0.72);
        const fy = y + Math.sin(t * 5 + i) * 1.5;
        ctx.save();
        ctx.shadowColor = '#ff7a45';
        ctx.shadowBlur = 16;
        ctx.fillStyle = '#ffdf9a';
        ctx.beginPath();
        ctx.arc(fx, fy, 3.4, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
        // Smoke wisp.
        ctx.save();
        ctx.globalAlpha = 0.16;
        ctx.fillStyle = '#ffd9b0';
        ctx.beginPath();
        ctx.arc(fx + Math.sin(t * 2 + i) * 5, fy - 12 - i * 2, 6 + i, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }
  }
  ctx.restore();
}

export function drawTargetRing(ctx, x, y, opts = {}) {
  const { t = 0, rx = 58, ry = 74, number = 11, ok = true, alpha = 1, tilt = 0, showNumber = true } = opts;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(x, y);
  ctx.rotate(tilt);
  const pulse = 0.72 + 0.28 * Math.sin(t * 3.2);
  const color = ok ? '#ffd27a' : '#f0654b';
  ctx.shadowColor = color;
  ctx.shadowBlur = 18 + pulse * 12;
  ctx.strokeStyle = color;
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.shadowBlur = 0;
  ctx.strokeStyle = 'rgba(101,224,230,0.9)';
  ctx.lineWidth = 2.5;
  ctx.setLineDash([12, 10]);
  ctx.lineDashOffset = -t * 22;
  ctx.beginPath();
  ctx.ellipse(0, 0, rx - 12, ry - 14, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);
  // Gate ticks.
  ctx.strokeStyle = '#fff3d0';
  ctx.lineWidth = 3;
  for (let i = 0; i < 8; i += 1) {
    const a = (i / 8) * Math.PI * 2;
    const ix = Math.cos(a) * (rx + 5);
    const iy = Math.sin(a) * (ry + 5);
    const ox = Math.cos(a) * (rx + 16);
    const oy = Math.sin(a) * (ry + 16);
    ctx.beginPath();
    ctx.moveTo(ix, iy);
    ctx.lineTo(ox, oy);
    ctx.stroke();
  }
  // Number plate.
  if (showNumber && number !== null && number !== undefined) {
    fillRound(ctx, -22, -15, 44, 30, 8, 'rgba(7,23,34,0.82)');
    strokeRound(ctx, -22, -15, 44, 30, 8, color, 2);
    text(ctx, String(number), 0, 8, { size: 24, font: FONTS.display, color: '#fff3d0', align: 'center' });
  }
  ctx.restore();
}

export function drawWake(ctx, x, y, t, opts = {}) {
  const { intensity = 1, bank = 0 } = opts;
  ctx.save();
  ctx.globalAlpha = 0.5;
  for (let i = 0; i < 12; i += 1) {
    const age = ((t * 1.4 + i / 12) % 1);
    const px = x - 60 - age * 220 + Math.sin(i * 2.1) * 18;
    const py = y + 40 + age * 50 + Math.sin(t * 3 + i) * 6 - bank * 0.3;
    const r = 4 + age * 18;
    ctx.fillStyle = `rgba(235,255,250,${(1 - age) * 0.35 * intensity})`;
    ctx.beginPath();
    ctx.arc(px, py, r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

export function drawGlideslopePill(ctx, x, y, w, h, stable, opts = {}) {
  fillRound(ctx, x, y, w, h, 6, stable ? 'rgba(46,158,107,0.9)' : 'rgba(217,72,47,0.92)');
  text(ctx, stable ? 'ON GLIDESLOPE' : 'OFF GLIDESLOPE', x + w / 2, y + h / 2 + 4, { size: opts.size || 11, font: FONTS.sans, color: COLORS.cream2, align: 'center', weight: 'bold' });
}

export function drawSwellMeter(ctx, x, y, w, phase) {
  drawBar(ctx, x, y, w, 6, (phase.phase || 0), { bg: 'rgba(7,23,34,0.35)', fill: phase.label === 'CREST' ? COLORS.red : phase.label === 'TROUGH' ? COLORS.teal3 : COLORS.amber });
}
