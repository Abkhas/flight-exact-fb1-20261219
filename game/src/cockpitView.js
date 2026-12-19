// Cockpit view: canopy frame, glare shield, wipers, windscreen rain and dashboard lip.
import { COLORS, FONTS, WORLD_Y } from './config.js';
import { fillRound, strokeRound, text, clamp } from './drawUtils.js';
import { createRandom } from './seededRandom.js';

const DROPS = (() => {
  const r = createRandom(4242);
  const out = [];
  for (let i = 0; i < 70; i += 1) {
    out.push({ x: 120 + r() * 1040, y: 120 + r() * 380, r: 1.2 + r() * 3.6, speed: 8 + r() * 26, len: 4 + r() * 18, a: 0.15 + r() * 0.35 });
  }
  return out;
})();

export function drawCockpitWorld(ctx, t, opts = {}) {
  // A subtle cabin tint and windscreen reflection over the outside world.
  const g = ctx.createLinearGradient(0, WORLD_Y, 0, 600);
  g.addColorStop(0, 'rgba(8,22,36,0.12)');
  g.addColorStop(0.55, 'rgba(8,22,36,0.02)');
  g.addColorStop(1, 'rgba(8,22,36,0.28)');
  ctx.fillStyle = g;
  ctx.fillRect(0, WORLD_Y, 1280, 600 - WORLD_Y);

  // Glass reflection streaks.
  ctx.save();
  ctx.globalAlpha = 0.08;
  ctx.fillStyle = '#dff6ff';
  ctx.beginPath();
  ctx.moveTo(160, 100);
  ctx.lineTo(360, 100);
  ctx.lineTo(250, 520);
  ctx.lineTo(120, 520);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(900, 100);
  ctx.lineTo(1000, 100);
  ctx.lineTo(890, 520);
  ctx.lineTo(820, 520);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // Windscreen rain droplets.
  for (let i = 0; i < DROPS.length; i += 1) {
    const d = DROPS[i];
    const yy = 100 + ((d.y - 100 + t * d.speed) % 420);
    const xx = d.x - (yy - d.y) * 0.08;
    ctx.save();
    ctx.globalAlpha = d.a;
    ctx.fillStyle = '#d9f4f8';
    ctx.beginPath();
    ctx.ellipse(xx, yy, d.r, d.r * (1.4 + d.len * 0.04), 0.15, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  // Two wipers.
  for (const [px, py, dir] of [[360, 540, 1], [920, 540, -1]]) {
    const sweep = Math.sin(t * 1.9 + dir) * 0.55;
    ctx.save();
    ctx.translate(px, py);
    ctx.rotate(-0.55 + sweep + (dir > 0 ? 0 : 0.8));
    ctx.strokeStyle = '#0b1822';
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0, -210);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(230,245,250,0.35)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-3, -30);
    ctx.lineTo(-3, -200);
    ctx.stroke();
    ctx.restore();
  }
}

export function drawCockpitFrame(ctx, t, opts = {}) {
  const { throttle = 41, speed = 74, altitude = 141, heading = 242 } = opts;
  // Top glare shield.
  const topG = ctx.createLinearGradient(0, WORLD_Y, 0, WORLD_Y + 40);
  topG.addColorStop(0, '#07131d');
  topG.addColorStop(0.6, '#122a3a');
  topG.addColorStop(1, '#1d3a4a');
  ctx.fillStyle = topG;
  ctx.beginPath();
  ctx.moveTo(0, WORLD_Y);
  ctx.lineTo(1280, WORLD_Y);
  ctx.lineTo(1280, WORLD_Y + 22);
  ctx.quadraticCurveTo(640, WORLD_Y + 58, 0, WORLD_Y + 22);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#b98a3e';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, WORLD_Y + 22);
  ctx.quadraticCurveTo(640, WORLD_Y + 58, 1280, WORLD_Y + 22);
  ctx.stroke();
  // Rivets.
  ctx.fillStyle = 'rgba(224,178,92,0.55)';
  for (let i = 0; i < 24; i += 1) {
    const x = 30 + i * 54;
    const y = WORLD_Y + 24 + Math.sin((i / 23) * Math.PI) * 15;
    ctx.beginPath();
    ctx.arc(x, y, 1.8, 0, Math.PI * 2);
    ctx.fill();
  }

  // Left A-pillar.
  const pillar = ctx.createLinearGradient(0, 0, 130, 0);
  pillar.addColorStop(0, '#050f18');
  pillar.addColorStop(0.55, '#132c3b');
  pillar.addColorStop(1, '#1d4150');
  ctx.fillStyle = pillar;
  ctx.beginPath();
  ctx.moveTo(0, WORLD_Y);
  ctx.lineTo(126, WORLD_Y + 30);
  ctx.lineTo(92, 560);
  ctx.lineTo(0, 600);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#b98a3e';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(126, WORLD_Y + 30);
  ctx.lineTo(92, 560);
  ctx.stroke();
  // Right A-pillar.
  ctx.save();
  ctx.translate(1280, 0);
  ctx.scale(-1, 1);
  ctx.fillStyle = pillar;
  ctx.beginPath();
  ctx.moveTo(0, WORLD_Y);
  ctx.lineTo(126, WORLD_Y + 30);
  ctx.lineTo(92, 560);
  ctx.lineTo(0, 600);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#b98a3e';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(126, WORLD_Y + 30);
  ctx.lineTo(92, 560);
  ctx.stroke();
  ctx.restore();

  // Dashboard lip.
  const dash = ctx.createLinearGradient(0, 520, 0, 600);
  dash.addColorStop(0, 'rgba(8,20,30,0.2)');
  dash.addColorStop(0.35, '#0d202d');
  dash.addColorStop(1, '#07131d');
  ctx.fillStyle = dash;
  ctx.beginPath();
  ctx.moveTo(0, 600);
  ctx.lineTo(0, 548);
  ctx.quadraticCurveTo(640, 512, 1280, 548);
  ctx.lineTo(1280, 600);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#b98a3e';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(0, 548);
  ctx.quadraticCurveTo(640, 512, 1280, 548);
  ctx.stroke();

  // Center compass housing on the glare shield.
  fillRound(ctx, 596, WORLD_Y + 6, 88, 34, 8, '#0a1a26');
  strokeRound(ctx, 596, WORLD_Y + 6, 88, 34, 8, '#b98a3e', 2);
  text(ctx, 'HAI AU 07', 640, WORLD_Y + 28, { size: 12, font: FONTS.mono, color: COLORS.amber2, align: 'center', weight: 'bold' });

  // Small standby instruments on the dashboard lip.
  drawMiniGauge(ctx, 220, 566, 34, speed, 0, 140, 'SPD', COLORS.amber);
  drawMiniGauge(ctx, 270, 566, 34, altitude, 0, 2000, 'ALT', COLORS.cyan);
  drawMiniGauge(ctx, 320, 566, 34, heading, 0, 360, 'HDG', COLORS.cream);
  drawMiniGauge(ctx, 1010, 566, 34, throttle, 0, 100, 'THR', COLORS.green);
  text(ctx, 'WATER LANDING', 640, 578, { size: 10, font: FONTS.mono, color: 'rgba(244,230,200,0.65)', align: 'center', weight: 'bold' });
  void t;
}

function drawMiniGauge(ctx, x, y, r, value, min, max, label, color) {
  ctx.save();
  ctx.translate(x, y);
  fillRound(ctx, -r, -r, r * 2, r * 2, r, '#0b1a24');
  strokeRound(ctx, -r, -r, r * 2, r * 2, r, '#b98a3e', 2);
  const pct = clamp((value - min) / (max - min), 0, 1);
  ctx.strokeStyle = color;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(0, 0, r - 6, Math.PI * 0.8, Math.PI * 0.8 + pct * Math.PI * 1.4);
  ctx.stroke();
  ctx.fillStyle = COLORS.cream;
  ctx.beginPath();
  ctx.arc(0, 0, 2.2, 0, Math.PI * 2);
  ctx.fill();
  text(ctx, label, 0, r + 10, { size: 8, font: FONTS.mono, color: COLORS.muted, align: 'center' });
  ctx.restore();
}

export function drawCockpitOverlay(ctx, t, opts = {}) {
  drawCockpitWorld(ctx, t, opts);
  drawCockpitFrame(ctx, t, opts);
}
