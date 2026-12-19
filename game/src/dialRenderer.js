// Brass instrument dials: bezel, cream face, ticks, green arc, redline, needle and digital readout.
import { COLORS, FONTS } from './config.js';
import { clamp, text } from './drawUtils.js';

export function drawDial(ctx, cx, cy, r, opts = {}) {
  const {
    value = 0,
    min = 0,
    max = 100,
    label = '',
    unit = '',
    decimals = 0,
    green = null,
    redline = null,
    accent = COLORS.red,
    size = 1,
  } = opts;
  const rr = r * size;

  // Bezel shadow and brass ring.
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.55)';
  ctx.shadowBlur = 10;
  ctx.shadowOffsetY = 3;
  ctx.fillStyle = '#6e4d22';
  ctx.beginPath();
  ctx.arc(cx, cy, rr + 7, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  const bezel = ctx.createLinearGradient(cx - rr, cy - rr, cx + rr, cy + rr);
  bezel.addColorStop(0, '#f0c97a');
  bezel.addColorStop(0.35, '#b98a3e');
  bezel.addColorStop(0.65, '#7a5525');
  bezel.addColorStop(1, '#e0b25c');
  ctx.fillStyle = bezel;
  ctx.beginPath();
  ctx.arc(cx, cy, rr + 6, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#3a2814';
  ctx.lineWidth = 2;
  ctx.stroke();

  // Face.
  const face = ctx.createRadialGradient(cx - rr * 0.25, cy - rr * 0.3, rr * 0.1, cx, cy, rr);
  face.addColorStop(0, '#fff8e6');
  face.addColorStop(0.7, '#f0e2c2');
  face.addColorStop(1, '#d7c39a');
  ctx.fillStyle = face;
  ctx.beginPath();
  ctx.arc(cx, cy, rr, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#4a341c';
  ctx.lineWidth = 2;
  ctx.stroke();

  const start = Math.PI * 0.75;
  const sweep = Math.PI * 1.5;
  const angleFor = (v) => start + clamp((v - min) / (max - min), 0, 1) * sweep;

  // Green arc.
  if (green) {
    ctx.strokeStyle = '#2e9e6b';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(cx, cy, rr - 9, angleFor(green[0]), angleFor(green[1]));
    ctx.stroke();
  }
  // Redline arc.
  if (redline !== null) {
    ctx.strokeStyle = '#d9482f';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(cx, cy, rr - 9, angleFor(redline), start + sweep);
    ctx.stroke();
  }

  // Ticks.
  for (let i = 0; i <= 10; i += 1) {
    const a = start + (i / 10) * sweep;
    const major = i % 2 === 0;
    const r1 = rr - (major ? 14 : 10);
    const r2 = rr - 4;
    ctx.strokeStyle = major ? '#2a241c' : 'rgba(42,36,28,0.55)';
    ctx.lineWidth = major ? 2.2 : 1.2;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1);
    ctx.lineTo(cx + Math.cos(a) * r2, cy + Math.sin(a) * r2);
    ctx.stroke();
  }

  // Label and value.
  text(ctx, label, cx, cy - rr * 0.34, { size: Math.max(7, rr * 0.19), font: FONTS.mono, color: '#4a3a28', align: 'center', weight: 'bold' });
  const shown = decimals > 0 ? Number(value).toFixed(decimals) : String(Math.round(value));
  text(ctx, shown, cx, cy + rr * 0.52, { size: Math.max(10, rr * 0.36), font: FONTS.display, color: '#172a36', align: 'center' });
  if (unit) text(ctx, unit, cx, cy + rr * 0.76, { size: Math.max(6, rr * 0.16), font: FONTS.mono, color: '#6b5a42', align: 'center', weight: 'bold' });

  // Needle.
  const a = angleFor(value);
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(a);
  ctx.shadowColor = 'rgba(0,0,0,0.35)';
  ctx.shadowBlur = 3;
  ctx.shadowOffsetY = 2;
  ctx.fillStyle = accent;
  ctx.beginPath();
  ctx.moveTo(-rr * 0.16, -rr * 0.055);
  ctx.lineTo(rr * 0.82, -rr * 0.022);
  ctx.lineTo(rr * 0.82, rr * 0.022);
  ctx.lineTo(-rr * 0.16, rr * 0.055);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
  // Hub.
  ctx.fillStyle = '#3a2814';
  ctx.beginPath();
  ctx.arc(cx, cy, rr * 0.11, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#e0b25c';
  ctx.beginPath();
  ctx.arc(cx, cy, rr * 0.055, 0, Math.PI * 2);
  ctx.fill();

  // Glass glint and a couple of fine wear scratches.
  ctx.save();
  ctx.globalAlpha = 0.18;
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.ellipse(cx - rr * 0.32, cy - rr * 0.38, rr * 0.34, rr * 0.16, -0.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 0.12;
  ctx.strokeStyle = '#3a2a1a';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(cx + rr * 0.18, cy - rr * 0.58);
  ctx.lineTo(cx + rr * 0.34, cy - rr * 0.34);
  ctx.moveTo(cx - rr * 0.52, cy + rr * 0.22);
  ctx.lineTo(cx - rr * 0.36, cy + rr * 0.3);
  ctx.stroke();
  ctx.restore();
  return { angle: a };
}

export function drawSmallGauge(ctx, cx, cy, r, value, opts = {}) {
  return drawDial(ctx, cx, cy, r, { size: 1, ...opts });
}
