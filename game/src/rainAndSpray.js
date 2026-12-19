// Slanted rain, lightning wash and spray particles. Rain angle follows the gust.
import { createRandom } from './seededRandom.js';

const DROPS = (() => {
  const r = createRandom(7719);
  const out = [];
  for (let i = 0; i < 160; i += 1) {
    out.push({ x: r() * 1400, y: r() * 560, len: 10 + r() * 26, speed: 420 + r() * 420, a: 0.12 + r() * 0.3, w: 0.8 + r() * 1.4 });
  }
  return out;
})();

export function drawRain(ctx, t, opts = {}) {
  const { gust = 20, intensity = 0.75, top = 82, bottom = 600, cockpit = false } = opts;
  const slant = 0.22 + Math.min(0.5, gust / 70);
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, top, 1280, bottom - top);
  ctx.clip();
  ctx.strokeStyle = '#d8f3f4';
  ctx.lineCap = 'round';
  for (let i = 0; i < DROPS.length; i += 1) {
    const d = DROPS[i];
    const y = top + ((d.y + t * d.speed) % (bottom - top + 80)) - 30;
    const x = ((d.x - t * d.speed * slant) % 1400 + 1400) % 1400 - 60;
    ctx.globalAlpha = d.a * intensity * (cockpit ? 0.7 : 1);
    ctx.lineWidth = d.w;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x - d.len * slant, y + d.len);
    ctx.stroke();
  }
  ctx.restore();
}

export function drawSpray(ctx, x, y, t, opts = {}) {
  const { intensity = 1, bank = 0, color = '#effff8' } = opts;
  ctx.save();
  for (let i = 0; i < 26; i += 1) {
    const seed = i * 7.13;
    const life = ((t * 1.8 + i * 0.137) % 1);
    const side = i % 2 === 0 ? -1 : 1;
    const px = x + side * (28 + life * 70 + Math.sin(seed) * 18) - bank * 0.8;
    const py = y + 38 + Math.sin(seed * 1.3) * 14 - life * 34 + life * life * 26;
    const r = 2 + life * 8 + (i % 3);
    ctx.globalAlpha = (1 - life) * 0.55 * intensity;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(px, py, r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

export function drawPropWash(ctx, x, y, t, opts = {}) {
  const { radius = 44, alpha = 0.35 } = opts;
  ctx.save();
  ctx.translate(x, y);
  ctx.globalAlpha = alpha;
  ctx.strokeStyle = '#fff8e0';
  ctx.lineWidth = 2;
  for (let i = 0; i < 3; i += 1) {
    const a = t * 18 + i * 2.1;
    ctx.beginPath();
    ctx.arc(0, 0, radius * (0.72 + i * 0.1), a, a + 1.7);
    ctx.stroke();
  }
  ctx.globalAlpha = alpha * 0.35;
  ctx.fillStyle = '#fff4d8';
  ctx.beginPath();
  ctx.ellipse(0, 0, radius, radius * 0.34, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export function drawLightningWash(ctx, flash, top = 82, bottom = 600) {
  if (flash <= 0) return;
  ctx.save();
  ctx.fillStyle = `rgba(255,244,205,${flash * 0.16})`;
  ctx.fillRect(0, top, 1280, bottom - top);
  ctx.restore();
}

export function drawRainMist(ctx, t, opts = {}) {
  const { alpha = 0.16, top = 82, bottom = 600 } = opts;
  const g = ctx.createLinearGradient(0, top, 0, bottom);
  g.addColorStop(0, `rgba(190,220,230,${alpha * 0.4})`);
  g.addColorStop(0.5, `rgba(190,220,230,${alpha * 0.1})`);
  g.addColorStop(1, `rgba(7,23,34,${alpha * 0.8})`);
  ctx.fillStyle = g;
  ctx.fillRect(0, top, 1280, bottom - top);
  void t;
}

export function drawLightningBolt(ctx, x, y, scale, alpha) {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.strokeStyle = '#fff6c8';
  ctx.lineWidth = 2.5 * scale;
  ctx.shadowColor = '#ffe28a';
  ctx.shadowBlur = 18;
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x - 16 * scale, y + 30 * scale);
  ctx.lineTo(x + 4 * scale, y + 32 * scale);
  ctx.lineTo(x - 12 * scale, y + 72 * scale);
  ctx.lineTo(x + 10 * scale, y + 42 * scale);
  ctx.lineTo(x - 6 * scale, y + 40 * scale);
  ctx.lineTo(x + 14 * scale, y);
  ctx.stroke();
  ctx.restore();
}
