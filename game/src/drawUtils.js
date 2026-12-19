// Canvas drawing helpers shared by every renderer. No game state lives here.
import { COLORS, FONTS } from './config.js';

export function clamp(v, a, b) {
  return Math.max(a, Math.min(b, v));
}

export function lerp(a, b, t) {
  return a + (b - a) * t;
}

export function easeOut(t) {
  return 1 - (1 - t) ** 3;
}

export function roundRectPath(ctx, x, y, w, h, r = 8) {
  const rr = Math.min(r, Math.abs(w) / 2, Math.abs(h) / 2);
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.lineTo(x + w - rr, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + rr);
  ctx.lineTo(x + w, y + h - rr);
  ctx.quadraticCurveTo(x + w, y + h, x + w - rr, y + h);
  ctx.lineTo(x + rr, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - rr);
  ctx.lineTo(x, y + rr);
  ctx.quadraticCurveTo(x, y, x + rr, y);
  ctx.closePath();
}

export function fillRound(ctx, x, y, w, h, r, fill) {
  roundRectPath(ctx, x, y, w, h, r);
  ctx.fillStyle = fill;
  ctx.fill();
}

export function strokeRound(ctx, x, y, w, h, r, stroke, width = 1) {
  roundRectPath(ctx, x, y, w, h, r);
  ctx.strokeStyle = stroke;
  ctx.lineWidth = width;
  ctx.stroke();
}

export function panel(ctx, x, y, w, h, opts = {}) {
  const {
    fill = COLORS.cream,
    stroke = COLORS.ink,
    r = 8,
    shadow = true,
    lineWidth = 2,
    shadowColor = 'rgba(0,0,0,0.35)',
    shadowBlur = 12,
    shadowY = 4,
  } = opts;
  ctx.save();
  if (shadow) {
    ctx.shadowColor = shadowColor;
    ctx.shadowBlur = shadowBlur;
    ctx.shadowOffsetY = shadowY;
  }
  fillRound(ctx, x, y, w, h, r, fill);
  ctx.restore();
  if (stroke && lineWidth > 0) strokeRound(ctx, x, y, w, h, r, stroke, lineWidth);
}

export function text(ctx, str, x, y, opts = {}) {
  const {
    size = 14,
    font = FONTS.sans,
    color = COLORS.ink,
    align = 'left',
    baseline = 'alphabetic',
    weight = '',
    stroke = null,
    strokeWidth = 3,
    alpha = 1,
    spacing = 0,
  } = opts;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.font = `${weight ? weight + ' ' : ''}${size}px ${font}`;
  ctx.textAlign = align;
  ctx.textBaseline = baseline;
  if (spacing) {
    try { ctx.letterSpacing = `${spacing}px`; } catch { /* older canvas */ }
  }
  if (stroke) {
    ctx.lineJoin = 'round';
    ctx.strokeStyle = stroke;
    ctx.lineWidth = strokeWidth;
    ctx.strokeText(String(str), x, y);
  }
  ctx.fillStyle = color;
  ctx.fillText(String(str), x, y);
  ctx.restore();
}

export function fitText(ctx, str, x, y, maxWidth, opts = {}) {
  let size = opts.size || 16;
  const font = opts.font || FONTS.sans;
  const weight = opts.weight || '';
  ctx.save();
  ctx.font = `${weight ? weight + ' ' : ''}${size}px ${font}`;
  const measured = ctx.measureText(String(str)).width;
  ctx.restore();
  if (measured > maxWidth && measured > 0) {
    size = Math.max(7, Math.floor(size * (maxWidth / measured) * 10) / 10);
  }
  text(ctx, str, x, y, { ...opts, size });
}

export function wrapText(ctx, str, x, y, maxWidth, lineHeight, opts = {}) {
  const words = String(str).split(/\s+/);
  const lines = [];
  let line = '';
  ctx.save();
  ctx.font = `${opts.weight || ''} ${opts.size || 14}px ${opts.font || FONTS.sans}`.trim();
  for (const word of words) {
    const test = line ? `${line} ${word}` : word;
    if (ctx.measureText(test).width > maxWidth && line) {
      lines.push(line);
      line = word;
    } else {
      line = test;
    }
  }
  if (line) lines.push(line);
  ctx.restore();
  for (let i = 0; i < lines.length; i += 1) {
    text(ctx, lines[i], x, y + i * lineHeight, opts);
  }
  return lines;
}

export function badge(ctx, label, x, y, w, h, opts = {}) {
  const {
    fill = COLORS.red,
    color = COLORS.cream2,
    size = 11,
    font = FONTS.sans,
    weight = 'bold',
    stroke = null,
    r = 5,
    align = 'center',
  } = opts;
  fillRound(ctx, x, y, w, h, r, fill);
  if (stroke) strokeRound(ctx, x, y, w, h, r, stroke, 1.5);
  const tx = align === 'center' ? x + w / 2 : x + 6;
  text(ctx, label, tx, y + h / 2 + size * 0.35, { size, font, color, align, weight });
}

export function checkbox(ctx, x, y, size, checked, opts = {}) {
  const color = checked ? (opts.checkedColor || COLORS.green2) : (opts.color || COLORS.ink2);
  fillRound(ctx, x, y, size, size, 3, checked ? color : 'transparent');
  strokeRound(ctx, x, y, size, size, 3, color, 1.8);
  if (checked) {
    ctx.save();
    ctx.strokeStyle = COLORS.cream2;
    ctx.lineWidth = 2.2;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x + size * 0.2, y + size * 0.52);
    ctx.lineTo(x + size * 0.43, y + size * 0.74);
    ctx.lineTo(x + size * 0.82, y + size * 0.26);
    ctx.stroke();
    ctx.restore();
  }
}

export function drawBar(ctx, x, y, w, h, pct, opts = {}) {
  const { bg = 'rgba(7,23,34,0.18)', fill = COLORS.teal2, r = h / 2, stroke = null } = opts;
  fillRound(ctx, x, y, w, h, r, bg);
  const fw = Math.max(0, Math.min(1, pct)) * w;
  if (fw > 0.5) fillRound(ctx, x, y, fw, h, Math.min(r, fw / 2), fill);
  if (stroke) strokeRound(ctx, x, y, w, h, r, stroke, 1);
}

export function drawDiamond(ctx, x, y, size, fill, stroke = null) {
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(x, y - size);
  ctx.lineTo(x + size, y);
  ctx.lineTo(x, y + size);
  ctx.lineTo(x - size, y);
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
  if (stroke) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = 2;
    ctx.stroke();
  }
  ctx.restore();
}

export function drawLightning(ctx, x, y, scale, alpha = 1) {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.strokeStyle = '#fff6c8';
  ctx.lineWidth = 2.4 * scale;
  ctx.lineJoin = 'round';
  ctx.shadowColor = '#ffe28a';
  ctx.shadowBlur = 14;
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x - 12 * scale, y + 26 * scale);
  ctx.lineTo(x + 3 * scale, y + 27 * scale);
  ctx.lineTo(x - 10 * scale, y + 58 * scale);
  ctx.lineTo(x + 8 * scale, y + 34 * scale);
  ctx.lineTo(x - 4 * scale, y + 33 * scale);
  ctx.lineTo(x + 12 * scale, y);
  ctx.stroke();
  ctx.restore();
}

export function drawWaveMark(ctx, x, y, w, color, alpha = 1) {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.strokeStyle = color;
  ctx.lineWidth = 2;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.bezierCurveTo(x + w * 0.2, y - w * 0.12, x + w * 0.3, y + w * 0.12, x + w * 0.5, y);
  ctx.bezierCurveTo(x + w * 0.65, y - w * 0.1, x + w * 0.8, y + w * 0.1, x + w, y);
  ctx.stroke();
  ctx.restore();
}

export function formatScore6(n) {
  return String(Math.max(0, Math.round(n))).padStart(6, '0');
}

export function formatClock(sec) {
  const s = Math.max(0, Math.floor(sec));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

export function formatClockLong(sec) {
  const s = Math.max(0, Math.floor(sec));
  return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
}
