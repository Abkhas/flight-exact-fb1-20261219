// Ha Long Bay sky, sun, karst towers and the closing storm wall. All shapes are hand-drawn canvas paths.
import { COLORS, FONTS } from './config.js';
import { clamp, text, drawLightning } from './drawUtils.js';

export const HORIZON_Y = 350;

const FAR_ISLANDS = [
  { x: 20, w: 150, h: 86 }, { x: 190, w: 100, h: 64 }, { x: 340, w: 80, h: 54 },
  { x: 470, w: 120, h: 72 }, { x: 640, w: 70, h: 48 }, { x: 760, w: 110, h: 70 },
  { x: 920, w: 90, h: 58 }, { x: 1080, w: 150, h: 82 }, { x: 1240, w: 100, h: 62 },
];
const MID_ISLANDS = [
  { x: 8, w: 190, h: 150 }, { x: 260, w: 120, h: 112 }, { x: 420, w: 86, h: 82 },
  { x: 760, w: 96, h: 92 }, { x: 900, w: 150, h: 136 }, { x: 1110, w: 170, h: 150 },
];
const NEAR_ISLANDS = [
  { x: -70, w: 250, h: 220 }, { x: 1150, w: 240, h: 210 },
];

function drawCloud(ctx, x, y, w, h, color, alpha = 1) {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(x, y, w * 0.5, h * 0.5, 0, 0, Math.PI * 2);
  ctx.ellipse(x - w * 0.28, y + h * 0.12, w * 0.32, h * 0.38, 0, 0, Math.PI * 2);
  ctx.ellipse(x + w * 0.3, y + h * 0.1, w * 0.34, h * 0.36, 0, 0, Math.PI * 2);
  ctx.ellipse(x + w * 0.06, y - h * 0.22, w * 0.3, h * 0.36, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export function drawSky(ctx, t, opts = {}) {
  const { storm = 0.7, flash = 0 } = opts;
  const g = ctx.createLinearGradient(0, 0, 0, HORIZON_Y + 20);
  g.addColorStop(0, '#06121e');
  g.addColorStop(0.32, '#10213a');
  g.addColorStop(0.58, '#3a2c4e');
  g.addColorStop(0.8, '#a04b47');
  g.addColorStop(1, '#ffad55');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 1280, HORIZON_Y + 30);

  // Warm sunset glow low on the horizon.
  const glow = ctx.createRadialGradient(560, 326, 10, 560, 326, 420);
  glow.addColorStop(0, 'rgba(255,196,108,0.62)');
  glow.addColorStop(0.35, 'rgba(255,138,61,0.28)');
  glow.addColorStop(1, 'rgba(255,138,61,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 130, 1280, 280);

  // Storm shadow coming in from the right.
  const sg = ctx.createLinearGradient(760, 0, 1280, 0);
  sg.addColorStop(0, 'rgba(6,18,30,0)');
  sg.addColorStop(0.45, `rgba(6,18,30,${0.32 + storm * 0.25})`);
  sg.addColorStop(1, `rgba(4,12,22,${0.72 + storm * 0.2})`);
  ctx.fillStyle = sg;
  ctx.fillRect(700, 0, 580, HORIZON_Y + 20);

  // Slow cloud bands.
  const clouds = [
    [130, 150, 260, 58, 0.55], [430, 112, 310, 62, 0.5], [740, 142, 280, 66, 0.55],
    [1020, 108, 360, 82, 0.7], [250, 220, 220, 42, 0.35], [600, 208, 250, 42, 0.32],
  ];
  for (let i = 0; i < clouds.length; i += 1) {
    const [x, y, w, h, a] = clouds[i];
    const drift = Math.sin(t * 0.045 + i * 1.7) * 26;
    drawCloud(ctx, x + drift, y, w, h, i > 3 ? '#182a40' : '#22324c', a * (0.7 + storm * 0.3));
  }
  if (flash > 0) {
    ctx.fillStyle = `rgba(255,244,200,${flash * 0.22})`;
    ctx.fillRect(0, 0, 1280, HORIZON_Y + 20);
  }
}

export function drawSun(ctx, x = 560, y = 320, r = 44, alpha = 1) {
  ctx.save();
  ctx.globalAlpha = alpha;
  const halo = ctx.createRadialGradient(x, y, r * 0.2, x, y, r * 5.2);
  halo.addColorStop(0, 'rgba(255,220,150,0.65)');
  halo.addColorStop(0.35, 'rgba(255,160,80,0.3)');
  halo.addColorStop(1, 'rgba(255,120,60,0)');
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(x, y, r * 5.2, 0, Math.PI * 2);
  ctx.fill();
  const disc = ctx.createLinearGradient(0, y - r, 0, y + r);
  disc.addColorStop(0, '#fff0b8');
  disc.addColorStop(0.55, '#ffc266');
  disc.addColorStop(1, '#ff7f3f');
  ctx.fillStyle = disc;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
  // Thin cloud slices across the sun.
  ctx.fillStyle = 'rgba(58,44,78,0.55)';
  ctx.fillRect(x - r * 1.1, y - r * 0.1, r * 2.2, r * 0.16);
  ctx.fillStyle = 'rgba(255,170,90,0.6)';
  ctx.fillRect(x - r * 0.95, y + r * 0.32, r * 1.9, r * 0.1);
  ctx.restore();
}

function drawKarstTower(ctx, x, baseY, w, h, fill, rim, opts = {}) {
  const { alpha = 1, vegetation = true, mist = true } = opts;
  ctx.save();
  ctx.globalAlpha = alpha;
  const top = baseY - h;
  const cx = x + w * 0.5;
  ctx.beginPath();
  ctx.moveTo(x, baseY);
  ctx.bezierCurveTo(x + w * 0.04, baseY - h * 0.35, x + w * 0.16, baseY - h * 0.62, x + w * 0.28, top + h * 0.08);
  ctx.bezierCurveTo(x + w * 0.36, top - h * 0.04, x + w * 0.56, top - h * 0.05, x + w * 0.68, top + h * 0.1);
  ctx.bezierCurveTo(x + w * 0.82, baseY - h * 0.5, x + w * 0.92, baseY - h * 0.24, x + w, baseY);
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();

  // Lit face on the sunset side.
  const lit = ctx.createLinearGradient(x, top, x + w, baseY);
  lit.addColorStop(0, rim);
  lit.addColorStop(0.42, 'rgba(255,170,90,0.08)');
  lit.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = lit;
  ctx.fill();

  // Limestone streaks.
  ctx.strokeStyle = 'rgba(255,220,170,0.13)';
  ctx.lineWidth = 1.4;
  for (let i = 1; i <= 4; i += 1) {
    const sx = x + w * (0.18 + i * 0.14);
    ctx.beginPath();
    ctx.moveTo(sx, top + h * 0.18);
    ctx.quadraticCurveTo(sx - w * 0.05, baseY - h * 0.45, sx + w * 0.03, baseY - h * 0.08);
    ctx.stroke();
  }

  if (vegetation) {
    ctx.fillStyle = '#1f4a45';
    for (let i = 0; i < 7; i += 1) {
      const vx = x + w * (0.2 + i * 0.1);
      const vy = top + h * (0.08 + (i % 3) * 0.07);
      ctx.beginPath();
      ctx.ellipse(vx, vy, w * 0.07, h * 0.035, -0.2, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  if (mist) {
    const mg = ctx.createLinearGradient(0, baseY - h * 0.25, 0, baseY + 8);
    mg.addColorStop(0, 'rgba(255,170,100,0)');
    mg.addColorStop(1, 'rgba(255,180,110,0.22)');
    ctx.fillStyle = mg;
    ctx.fillRect(x - w * 0.1, baseY - h * 0.25, w * 1.2, h * 0.25 + 8);
  }
  ctx.restore();
}

export function drawKarst(ctx, t, scroll = 0, opts = {}) {
  const { storm = 0.7, cockpit = false } = opts;
  const baseY = HORIZON_Y + 6;

  // Far layer.
  const farShift = -((scroll * 8) % 1400);
  for (let rep = -1; rep <= 1; rep += 1) {
    for (const isl of FAR_ISLANDS) {
      const x = isl.x + farShift + rep * 1400 + (cockpit ? 40 : 0);
      drawKarstTower(ctx, x, baseY - 2, isl.w, isl.h, '#2b3d57', 'rgba(255,170,100,0.20)', { alpha: 0.82, vegetation: false, mist: false });
    }
  }
  // Mid layer.
  const midShift = -((scroll * 16) % 1400);
  for (let rep = -1; rep <= 1; rep += 1) {
    for (const isl of MID_ISLANDS) {
      const x = isl.x + midShift + rep * 1400;
      drawKarstTower(ctx, x, baseY + 12, isl.w, isl.h, '#17384b', 'rgba(255,160,90,0.32)', { alpha: 0.96 });
    }
  }
  // Near framing towers.
  const nearShift = -((scroll * 28) % 1500);
  for (let rep = -1; rep <= 1; rep += 1) {
    for (const isl of NEAR_ISLANDS) {
      const x = isl.x + nearShift + rep * 1500;
      drawKarstTower(ctx, x, baseY + 26, isl.w, isl.h, '#0c2433', 'rgba(255,150,80,0.28)', { alpha: 1 });
    }
  }

  // Low mist band over the waterline.
  const mist = ctx.createLinearGradient(0, HORIZON_Y - 26, 0, HORIZON_Y + 26);
  mist.addColorStop(0, 'rgba(255,180,120,0)');
  mist.addColorStop(0.5, `rgba(255,190,130,${0.14 + storm * 0.04})`);
  mist.addColorStop(1, 'rgba(255,180,120,0)');
  ctx.fillStyle = mist;
  ctx.fillRect(0, HORIZON_Y - 26, 1280, 52);
}

export function stormFlash(t, intensity = 1) {
  const cycle = (t * 0.42) % 1;
  const a = Math.max(0, Math.sin(cycle * Math.PI * 2));
  const b = Math.max(0, Math.sin((t * 1.37 + 0.4) * Math.PI * 2));
  return clamp((a ** 8) * 0.85 + (b ** 14) * 0.45, 0, 1) * intensity;
}

export function drawStormWall(ctx, t, wallNm = 2.8, opts = {}) {
  const { intensity = null, cockpit = false, label = true } = opts;
  const k = intensity ?? clamp(1.25 - wallNm / 26, 0.28, 1);
  const flash = stormFlash(t, k);
  const right = 1280;
  const leftEdge = right - 160 - k * 230;
  const topY = 80 - k * 30;
  const baseY = HORIZON_Y + 12;

  // Rain shaft below the wall.
  const shaft = ctx.createLinearGradient(leftEdge, baseY - 20, right, baseY + 60);
  shaft.addColorStop(0, 'rgba(8,22,36,0)');
  shaft.addColorStop(0.35, `rgba(8,22,36,${0.25 + k * 0.25})`);
  shaft.addColorStop(1, `rgba(5,15,28,${0.55 + k * 0.25})`);
  ctx.fillStyle = shaft;
  ctx.beginPath();
  ctx.moveTo(leftEdge + 60, baseY - 80);
  ctx.lineTo(right, baseY - 80);
  ctx.lineTo(right, baseY + 70);
  ctx.lineTo(leftEdge - 20, baseY + 70);
  ctx.closePath();
  ctx.fill();

  // Towering cumulonimbus lobes.
  const lobes = [
    [leftEdge + 40, baseY - 90, 150 + k * 40, 120 + k * 30, '#16283e'],
    [leftEdge + 130, baseY - 170, 170 + k * 50, 135 + k * 38, '#1c3049'],
    [leftEdge + 250, baseY - 210, 190 + k * 55, 150 + k * 42, '#12243a'],
    [leftEdge + 370, baseY - 160, 170 + k * 45, 140 + k * 36, '#0e1e33'],
    [leftEdge + 90, baseY - 250, 180 + k * 40, 125 + k * 30, '#223a55'],
    [leftEdge + 290, baseY - 280, 210 + k * 45, 130 + k * 32, '#1a2f49'],
    [leftEdge + 450, baseY - 240, 190 + k * 40, 140 + k * 30, '#0b1a2d'],
  ];
  for (let i = 0; i < lobes.length; i += 1) {
    const [x, y, rx, ry, color] = lobes[i];
    const wob = Math.sin(t * 0.22 + i * 1.3) * 8;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.ellipse(x + wob, y, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  // Warm rim on the sunset side of the wall.
  ctx.save();
  ctx.globalAlpha = 0.24 + k * 0.16;
  ctx.strokeStyle = '#ff9a55';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(leftEdge + 30, topY + 130);
  ctx.bezierCurveTo(leftEdge + 80, topY + 30, leftEdge + 210, topY + 10, leftEdge + 300, topY + 70);
  ctx.stroke();
  ctx.restore();

  // Cloud shelf at the base.
  ctx.fillStyle = 'rgba(7,18,30,0.82)';
  ctx.beginPath();
  ctx.ellipse(leftEdge + 160, baseY - 22, 220 + k * 40, 34 + k * 12, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(leftEdge + 380, baseY - 16, 190 + k * 30, 30 + k * 10, 0, 0, Math.PI * 2);
  ctx.fill();

  // Lightning inside the wall.
  if (flash > 0.35) {
    const lx = leftEdge - 30 + Math.sin(t * 0.9) * 45;
    drawLightning(ctx, lx, baseY - 210, 1.15 + k * 0.25, Math.min(1, flash * 1.2));
    if (flash > 0.7) drawLightning(ctx, lx + 120, baseY - 170, 0.9, flash);
  }
  // Flash glow.
  if (flash > 0) {
    const fg = ctx.createRadialGradient(leftEdge - 10, baseY - 170, 10, leftEdge - 10, baseY - 170, 260);
    fg.addColorStop(0, `rgba(255,240,190,${flash * 0.5})`);
    fg.addColorStop(1, 'rgba(255,240,190,0)');
    ctx.fillStyle = fg;
    ctx.fillRect(leftEdge - 80, 0, 520, baseY + 20);
  }
  // Wall label tick for the storm front.
  if (!cockpit && label) {
    ctx.save();
    ctx.globalAlpha = 0.8;
    text(ctx, 'WALL', leftEdge + 40, baseY - 30, { size: 10, font: FONTS.mono, color: '#ffd27a', weight: 'bold' });
    ctx.restore();
  }
  return flash;
}

export function drawStormEyes(ctx, t, x, y, count = 3) {
  // A compact row of storm-eye marks used on the right panel and chart.
  for (let i = 0; i < 6; i += 1) {
    ctx.save();
    ctx.globalAlpha = i < count ? 1 : 0.25;
    ctx.strokeStyle = i < count ? COLORS.amber : COLORS.ink2;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(x + i * 15, y, 4.5, 0, Math.PI * 2);
    ctx.stroke();
    if (i < count) {
      ctx.fillStyle = COLORS.red;
      ctx.beginPath();
      ctx.arc(x + i * 15, y, 2, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
}
