// The living bay: bobbing junks with lanterns, the lighthouse beam, waving rescuees, stretcher,
// crates and the Cua Van ramp scene for the turnaround screen.
import { COLORS, FONTS } from './config.js';
import { clamp, fillRound, strokeRound, text, drawWaveMark, roundRectPath } from './drawUtils.js';
import { drawSky, drawKarst, drawStormWall, HORIZON_Y } from './karstWorld.js';
import { drawSea } from './seaRenderer.js';

export function drawJunk(ctx, x, y, scale, t, opts = {}) {
  const { sail = '#b33a2e', lantern = true, crew = true, flip = false } = opts;
  const bob = Math.sin(t * 1.3 + x * 0.01) * 4 * scale;
  const rock = Math.sin(t * 1.05 + x * 0.02) * 0.045;
  ctx.save();
  ctx.translate(x, y + bob);
  ctx.scale(flip ? -scale : scale, scale);
  ctx.rotate(rock);

  // Hull.
  ctx.beginPath();
  ctx.moveTo(-62, 0);
  ctx.quadraticCurveTo(-48, 22, 0, 24);
  ctx.quadraticCurveTo(50, 22, 66, -2);
  ctx.lineTo(48, -8);
  ctx.quadraticCurveTo(0, 4, -48, -6);
  ctx.closePath();
  ctx.fillStyle = '#3a2118';
  ctx.fill();
  ctx.strokeStyle = '#1b0f0b';
  ctx.lineWidth = 2;
  ctx.stroke();
  // Deck stripe.
  ctx.fillStyle = '#c58a4a';
  ctx.fillRect(-44, -8, 86, 4);
  // Cabin.
  fillRound(ctx, -22, -26, 36, 20, 3, '#5b3422');
  ctx.fillStyle = '#ffcf7a';
  ctx.fillRect(-16, -21, 8, 7);
  ctx.fillRect(-4, -21, 8, 7);

  // Mast and battened sail.
  ctx.strokeStyle = '#2a1810';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(0, -8);
  ctx.lineTo(0, -104);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(-38, -16);
  ctx.quadraticCurveTo(-34, -78, 0, -96);
  ctx.quadraticCurveTo(32, -78, 36, -18);
  ctx.closePath();
  ctx.fillStyle = sail;
  ctx.fill();
  ctx.strokeStyle = '#5e1d17';
  ctx.lineWidth = 2;
  ctx.stroke();
  // Sail battens.
  ctx.strokeStyle = 'rgba(40,12,10,0.55)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 4; i += 1) {
    const yy = -78 + i * 15;
    ctx.beginPath();
    ctx.moveTo(-26 + i * 3, yy);
    ctx.lineTo(26 - i * 3, yy - 2);
    ctx.stroke();
  }
  // Lantern.
  if (lantern) {
    const lx = 30;
    const ly = -34 + Math.sin(t * 2.2) * 2;
    ctx.save();
    ctx.shadowColor = '#ffb347';
    ctx.shadowBlur = 22;
    ctx.fillStyle = '#ffd27a';
    ctx.beginPath();
    ctx.arc(lx, ly, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    ctx.strokeStyle = '#2a1810';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(lx, ly - 5);
    ctx.lineTo(lx, -46);
    ctx.stroke();
  }
  // Crew waving.
  if (crew) {
    for (let i = 0; i < 2; i += 1) {
      const cx = -30 + i * 18;
      const wave = Math.sin(t * 4 + i * 1.7) * 0.5;
      ctx.fillStyle = '#f2d7b0';
      ctx.beginPath();
      ctx.arc(cx, -18, 4.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#f2d7b0';
      ctx.lineWidth = 2.4;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(cx + 3, -15);
      ctx.lineTo(cx + 10, -28 - wave * 6);
      ctx.stroke();
      ctx.fillStyle = i === 0 ? '#2f8f8a' : '#d9482f';
      ctx.fillRect(cx - 5, -14, 10, 11);
    }
  }
  ctx.restore();
}

export function drawLighthouse(ctx, x, y, scale, t, opts = {}) {
  const { beam = true, flash = 0, beamDir = 1 } = opts;
  const sweep = Math.sin(t * 0.7) * 0.55;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  // Rock base.
  ctx.fillStyle = '#102a36';
  ctx.beginPath();
  ctx.ellipse(0, 6, 42, 15, 0, 0, Math.PI * 2);
  ctx.fill();
  // Tower.
  ctx.beginPath();
  ctx.moveTo(-15, 0);
  ctx.lineTo(-9, -86);
  ctx.lineTo(9, -86);
  ctx.lineTo(15, 0);
  ctx.closePath();
  const tg = ctx.createLinearGradient(-15, 0, 15, 0);
  tg.addColorStop(0, '#e8dcc0');
  tg.addColorStop(0.55, '#f7ecd4');
  tg.addColorStop(1, '#b7a88b');
  ctx.fillStyle = tg;
  ctx.fill();
  ctx.strokeStyle = '#5a4a36';
  ctx.lineWidth = 2;
  ctx.stroke();
  // Red bands.
  ctx.fillStyle = '#c94631';
  ctx.beginPath();
  ctx.moveTo(-13, -28);
  ctx.lineTo(-12, -44);
  ctx.lineTo(12, -44);
  ctx.lineTo(13, -28);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(-10, -66);
  ctx.lineTo(-9, -78);
  ctx.lineTo(9, -78);
  ctx.lineTo(10, -66);
  ctx.closePath();
  ctx.fill();
  // Gallery and lamp.
  fillRound(ctx, -14, -94, 28, 8, 2, '#3a2a20');
  fillRound(ctx, -9, -110, 18, 18, 3, '#ffe6a8');
  ctx.save();
  ctx.shadowColor = '#ffd27a';
  ctx.shadowBlur = 28;
  ctx.fillStyle = '#fff2c0';
  ctx.beginPath();
  ctx.arc(0, -101, 6, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  ctx.fillStyle = '#3a2a20';
  ctx.beginPath();
  ctx.moveTo(-12, -110);
  ctx.lineTo(0, -122);
  ctx.lineTo(12, -110);
  ctx.closePath();
  ctx.fill();
  // Beam.
  if (beam) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = 0.22 + flash * 0.1;
    ctx.fillStyle = '#ffe6a8';
    ctx.beginPath();
    ctx.moveTo(0, -101);
    ctx.lineTo((170 + sweep * 60) * beamDir, -150 + sweep * 30);
    ctx.lineTo((170 + sweep * 60) * beamDir, -70 + sweep * 30);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
  ctx.restore();
}

export function drawRescuees(ctx, x, y, t, opts = {}) {
  const { count = 3, scale = 1 } = opts;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  for (let i = 0; i < count; i += 1) {
    const px = i * 18 - (count - 1) * 9;
    const wave = Math.sin(t * 5 + i * 1.4) * 0.7;
    ctx.fillStyle = i % 2 ? '#f2d7b0' : '#e8bd8a';
    ctx.beginPath();
    ctx.arc(px, -18, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = i % 2 ? '#2f8f8a' : '#d9482f';
    ctx.fillRect(px - 5, -13, 10, 14);
    ctx.strokeStyle = '#f2d7b0';
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(px + 4, -10);
    ctx.lineTo(px + 12, -26 - wave * 7);
    ctx.stroke();
  }
  ctx.restore();
}

export function drawStretcher(ctx, x, y, scale, t) {
  const bob = Math.sin(t * 3.2) * 2;
  ctx.save();
  ctx.translate(x, y + bob);
  ctx.scale(scale, scale);
  // Poles.
  ctx.strokeStyle = '#d8c7a4';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(-52, 0);
  ctx.lineTo(52, 0);
  ctx.stroke();
  // Blanket and patient.
  fillRound(ctx, -34, -16, 68, 18, 7, '#d9482f');
  fillRound(ctx, -30, -22, 26, 14, 6, '#f4e6c8');
  ctx.fillStyle = '#f2d7b0';
  ctx.beginPath();
  ctx.arc(-34, -18, 7, 0, Math.PI * 2);
  ctx.fill();
  // Medics.
  for (const side of [-1, 1]) {
    const px = side * 42;
    ctx.fillStyle = '#e8bd8a';
    ctx.beginPath();
    ctx.arc(px, -38, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#17384b';
    ctx.fillRect(px - 7, -32, 14, 24);
    ctx.strokeStyle = '#17384b';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(px - side * 2, -24);
    ctx.lineTo(px - side * 12, -8);
    ctx.stroke();
    // Legs.
    ctx.beginPath();
    ctx.moveTo(px - 4, -8);
    ctx.lineTo(px - 6 + Math.sin(t * 6 + side) * 4, 8);
    ctx.moveTo(px + 4, -8);
    ctx.lineTo(px + 6 - Math.sin(t * 6 + side) * 4, 8);
    ctx.stroke();
  }
  ctx.restore();
}

export function drawCrates(ctx, x, y, scale, t) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  const boxes = [
    [-30, -26, 30, 26, '#b98548'], [2, -22, 26, 22, '#a36f3a'], [-12, -50, 24, 24, '#c99755'],
  ];
  for (let i = 0; i < boxes.length; i += 1) {
    const [bx, by, bw, bh, color] = boxes[i];
    fillRound(ctx, bx, by, bw, bh, 2, color);
    strokeRound(ctx, bx, by, bw, bh, 2, '#4a2e18', 2);
    ctx.strokeStyle = 'rgba(74,46,24,0.55)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(bx + 3, by + 3);
    ctx.lineTo(bx + bw - 3, by + bh - 3);
    ctx.moveTo(bx + bw - 3, by + 3);
    ctx.lineTo(bx + 3, by + bh - 3);
    ctx.stroke();
  }
  // Lantern on top.
  ctx.save();
  ctx.shadowColor = '#ffb347';
  ctx.shadowBlur = 22;
  ctx.fillStyle = '#ffd27a';
  ctx.beginPath();
  ctx.arc(16, -58 + Math.sin(t * 2) * 1.5, 5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  ctx.restore();
}

export function drawMechanic(ctx, x, y, scale, t) {
  const sway = Math.sin(t * 1.4) * 2;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  // Boots.
  fillRound(ctx, -18, -14, 16, 16, 4, '#2b211b');
  fillRound(ctx, 2, -14, 16, 16, 4, '#2b211b');
  // Overalls.
  fillRound(ctx, -22, -78, 44, 68, 10, '#1f5a66');
  fillRound(ctx, -16, -78, 32, 34, 6, '#2a7682');
  // Belt and tools.
  ctx.fillStyle = '#d9a441';
  ctx.fillRect(-22, -42, 44, 6);
  fillRound(ctx, 16, -44, 12, 18, 2, '#8a5a2b');
  // Arms.
  ctx.strokeStyle = '#2a7682';
  ctx.lineWidth = 13;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-20, -68);
  ctx.lineTo(-34, -44 + sway);
  ctx.moveTo(20, -68);
  ctx.lineTo(36, -52 - sway);
  ctx.stroke();
  // Hands.
  ctx.fillStyle = '#e8bd8a';
  ctx.beginPath();
  ctx.arc(-35, -42 + sway, 6, 0, Math.PI * 2);
  ctx.arc(37, -50 - sway, 6, 0, Math.PI * 2);
  ctx.fill();
  // Head.
  ctx.fillStyle = '#e8bd8a';
  ctx.beginPath();
  ctx.ellipse(0, -98, 17, 19, 0, 0, Math.PI * 2);
  ctx.fill();
  // Hair / cap.
  ctx.fillStyle = '#2a1a12';
  ctx.beginPath();
  ctx.arc(0, -104, 18, Math.PI, 0);
  ctx.fill();
  fillRound(ctx, -22, -110, 44, 9, 4, '#d9482f');
  fillRound(ctx, 8, -108, 22, 6, 3, '#b83723');
  // Face.
  ctx.fillStyle = '#2a1a12';
  ctx.beginPath();
  ctx.arc(-6, -97, 2, 0, Math.PI * 2);
  ctx.arc(6, -97, 2, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#7a3a2a';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(0, -90, 5, 0.15 * Math.PI, 0.85 * Math.PI);
  ctx.stroke();
  // Wrench in hand.
  ctx.strokeStyle = '#cfd6d8';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(38, -50);
  ctx.lineTo(52, -76 - sway);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(54, -80 - sway, 6, 0.2, Math.PI * 1.5);
  ctx.stroke();
  ctx.restore();
}

export function drawMooredBoat(ctx, x, y, scale, t) {
  const bob = Math.sin(t * 1.1) * 3;
  ctx.save();
  ctx.translate(x, y + bob);
  ctx.scale(scale, scale);
  // Hull.
  ctx.beginPath();
  ctx.moveTo(-150, 0);
  ctx.quadraticCurveTo(-120, 44, -20, 46);
  ctx.lineTo(120, 40);
  ctx.quadraticCurveTo(170, 26, 190, -4);
  ctx.lineTo(130, -10);
  ctx.quadraticCurveTo(0, 10, -110, -8);
  ctx.closePath();
  const hg = ctx.createLinearGradient(0, -10, 0, 46);
  hg.addColorStop(0, '#f4e6c8');
  hg.addColorStop(0.55, '#e2cfa6');
  hg.addColorStop(1, '#9c6b3a');
  ctx.fillStyle = hg;
  ctx.fill();
  ctx.strokeStyle = '#3a2a20';
  ctx.lineWidth = 3;
  ctx.stroke();
  // Red cheatline.
  ctx.strokeStyle = '#d9482f';
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.moveTo(-120, 12);
  ctx.quadraticCurveTo(10, 24, 160, 8);
  ctx.stroke();
  // Cabin.
  fillRound(ctx, -40, -46, 120, 44, 10, '#f4e6c8');
  strokeRound(ctx, -40, -46, 120, 44, 10, '#3a2a20', 3);
  fillRound(ctx, -26, -36, 26, 18, 4, '#17384b');
  fillRound(ctx, 8, -36, 26, 18, 4, '#17384b');
  fillRound(ctx, 42, -36, 24, 18, 4, '#17384b');
  // Wing and engines.
  fillRound(ctx, -80, -62, 190, 12, 5, '#f4e6c8');
  strokeRound(ctx, -80, -62, 190, 12, 5, '#3a2a20', 2.5);
  for (const ex of [-30, 70]) {
    fillRound(ctx, ex - 14, -76, 28, 18, 7, '#d9482f');
    ctx.fillStyle = '#fff2d0';
    ctx.beginPath();
    ctx.ellipse(ex, -76, 16, 5, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  // Tail.
  ctx.beginPath();
  ctx.moveTo(-128, -8);
  ctx.lineTo(-156, -64);
  ctx.lineTo(-118, -58);
  ctx.lineTo(-96, -8);
  ctx.closePath();
  ctx.fillStyle = '#d9482f';
  ctx.fill();
  ctx.strokeStyle = '#3a2a20';
  ctx.lineWidth = 2.5;
  ctx.stroke();
  text(ctx, '07', -124, -26, { size: 20, font: FONTS.display, color: '#fff3d0', align: 'center' });
  // Float.
  fillRound(ctx, -60, 46, 130, 14, 7, '#d9482f');
  ctx.restore();
}

export function drawRampInset(ctx, x, y, w, h, t, opts = {}) {
  const { storm = 0.75, flash = 0, landfallSec = 3120 } = opts;
  ctx.save();
  roundRectPath(ctx, x, y, w, h, 10);
  ctx.clip();
  // Dusk sky.
  const sky = ctx.createLinearGradient(0, y, 0, y + h * 0.66);
  sky.addColorStop(0, '#0b1f33');
  sky.addColorStop(0.45, '#3c2e50');
  sky.addColorStop(0.8, '#b65440');
  sky.addColorStop(1, '#ffb35c');
  ctx.fillStyle = sky;
  ctx.fillRect(x, y, w, h);
  // Sun glow.
  const sx = x + w * 0.24;
  const sy = y + h * 0.44;
  const glow = ctx.createRadialGradient(sx, sy, 4, sx, sy, h * 0.75);
  glow.addColorStop(0, 'rgba(255,214,140,0.9)');
  glow.addColorStop(0.35, 'rgba(255,150,80,0.35)');
  glow.addColorStop(1, 'rgba(255,150,80,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = '#ffd58a';
  ctx.beginPath();
  ctx.arc(sx, sy, h * 0.12, 0, Math.PI * 2);
  ctx.fill();
  // Storm wall on the right.
  const wallX = x + w * 0.72;
  const wallG = ctx.createLinearGradient(wallX, 0, x + w, 0);
  wallG.addColorStop(0, 'rgba(7,23,34,0)');
  wallG.addColorStop(0.4, 'rgba(10,24,40,0.75)');
  wallG.addColorStop(1, 'rgba(5,15,28,0.95)');
  ctx.fillStyle = wallG;
  ctx.fillRect(wallX, y, x + w - wallX, h);
  for (let i = 0; i < 5; i += 1) {
    ctx.fillStyle = i % 2 ? '#1b3049' : '#12243a';
    ctx.beginPath();
    ctx.ellipse(wallX + 40 + i * 42, y + h * 0.36 - (i % 2) * 20, 58, 42, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  if (flash > 0.35) {
    ctx.save();
    ctx.globalAlpha = Math.min(1, flash * 1.2);
    ctx.strokeStyle = '#fff6c8';
    ctx.lineWidth = 2.4;
    ctx.shadowColor = '#ffe28a';
    ctx.shadowBlur = 12;
    ctx.beginPath();
    ctx.moveTo(wallX + 80, y + 34);
    ctx.lineTo(wallX + 68, y + 62);
    ctx.lineTo(wallX + 84, y + 64);
    ctx.lineTo(wallX + 70, y + 98);
    ctx.stroke();
    ctx.restore();
  }
  // Horizon karst silhouettes.
  const horizon = y + h * 0.62;
  const towers = [[0.04, 0.26, 0.42], [0.18, 0.16, 0.3], [0.34, 0.2, 0.36], [0.52, 0.14, 0.28], [0.66, 0.18, 0.34]];
  for (const [fx, fw, fh] of towers) {
    const tx = x + w * fx;
    const tw = w * fw * 0.42;
    const th = h * fh;
    ctx.fillStyle = '#17384b';
    ctx.beginPath();
    ctx.moveTo(tx, horizon);
    ctx.bezierCurveTo(tx + tw * 0.1, horizon - th * 0.5, tx + tw * 0.25, horizon - th * 0.95, tx + tw * 0.5, horizon - th);
    ctx.bezierCurveTo(tx + tw * 0.75, horizon - th * 0.95, tx + tw * 0.9, horizon - th * 0.5, tx + tw, horizon);
    ctx.closePath();
    ctx.fill();
  }
  // Sea band.
  const sea = ctx.createLinearGradient(0, horizon, 0, y + h);
  sea.addColorStop(0, '#1a6b77');
  sea.addColorStop(0.5, '#0b5266');
  sea.addColorStop(1, '#072f42');
  ctx.fillStyle = sea;
  ctx.fillRect(x, horizon, w, y + h - horizon);
  // Swell strokes.
  ctx.strokeStyle = 'rgba(139,230,223,0.35)';
  ctx.lineWidth = 1.4;
  for (let i = 0; i < 5; i += 1) {
    const yy = horizon + 8 + i * 11;
    ctx.beginPath();
    for (let xx = x; xx <= x + w; xx += 18) {
      const y2 = yy + Math.sin(xx * 0.05 + t * 1.4 + i) * 2.2;
      if (xx === x) ctx.moveTo(xx, y2);
      else ctx.lineTo(xx, y2);
    }
    ctx.stroke();
  }
  // Dock / ramp foreground.
  const dockY = y + h - 46;
  ctx.fillStyle = '#3a2d24';
  ctx.beginPath();
  ctx.moveTo(x, dockY + 8);
  ctx.lineTo(x + w * 0.5, dockY - 4);
  ctx.lineTo(x + w, dockY + 10);
  ctx.lineTo(x + w, y + h);
  ctx.lineTo(x, y + h);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,190,120,0.35)';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(x, dockY + 8);
  ctx.lineTo(x + w * 0.5, dockY - 4);
  ctx.lineTo(x + w, dockY + 10);
  ctx.stroke();
  // Moored flying boat.
  drawMooredBoat(ctx, x + w * 0.63, dockY - 6, 0.62, t);
  // Crates, drums, mechanic, stretcher.
  drawCrates(ctx, x + w * 0.12, dockY + 18, 0.62, t);
  for (let i = 0; i < 2; i += 1) {
    fillRound(ctx, x + w * 0.24 + i * 16, dockY + 2, 14, 24, 3, i ? '#d9482f' : '#c58b2b');
  }
  drawMechanic(ctx, x + w * 0.36, dockY + 34, 0.86, t);
  drawStretcher(ctx, x + w * 0.86, dockY + 22, 0.62, t);
  // Lanterns.
  for (const [fx, fy] of [[0.07, 0.42], [0.47, 0.5], [0.95, 0.48]]) {
    ctx.save();
    ctx.shadowColor = '#ffb347';
    ctx.shadowBlur = 16;
    ctx.fillStyle = '#ffe0a0';
    ctx.beginPath();
    ctx.arc(x + w * fx, y + h * fy + Math.sin(t * 2 + fx * 9) * 1.5, 3.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  // Slanted rain.
  ctx.strokeStyle = 'rgba(220,245,250,0.28)';
  ctx.lineWidth = 1.2;
  for (let i = 0; i < 34; i += 1) {
    const rx = x + ((i * 83 + t * 160) % w);
    const ry = y + ((i * 47 + t * 210) % h);
    ctx.beginPath();
    ctx.moveTo(rx, ry);
    ctx.lineTo(rx - 5, ry + 14);
    ctx.stroke();
  }
  // Vignette and border.
  const vg = ctx.createLinearGradient(0, y, 0, y + h);
  vg.addColorStop(0, 'rgba(4,12,18,0.25)');
  vg.addColorStop(0.5, 'rgba(4,12,18,0)');
  vg.addColorStop(1, 'rgba(4,12,18,0.35)');
  ctx.fillStyle = vg;
  ctx.fillRect(x, y, w, h);
  ctx.restore();
  strokeRound(ctx, x, y, w, h, 10, 'rgba(185,138,62,0.85)', 2.5);
  // Labels.
  fillRound(ctx, x + 12, y + h - 26, 190, 18, 4, 'rgba(7,23,34,0.82)');
  text(ctx, 'CUA VAN RAMP · HAI AU 07', x + 20, y + h - 13, { size: 9, font: FONTS.mono, color: COLORS.amber2, weight: 'bold' });
  fillRound(ctx, x + w - 150, y + h - 26, 138, 18, 4, 'rgba(7,23,34,0.82)');
  text(ctx, `SWELL ${opts.swell || '1.8M / 7S'}`, x + w - 22, y + h - 13, { size: 9, font: FONTS.mono, color: COLORS.cream2, align: 'right', weight: 'bold' });
  void storm;
  void landfallSec;
}

export function drawRampScene(ctx, t, opts = {}) {
  const { storm = 0.7, flash = 0, landfallSec = 3120 } = opts;
  // Sky and far bay.
  drawSky(ctx, t, { storm, flash });
  // Dusk sun lower.
  ctx.save();
  const halo = ctx.createRadialGradient(250, 310, 10, 250, 310, 300);
  halo.addColorStop(0, 'rgba(255,200,120,0.7)');
  halo.addColorStop(0.4, 'rgba(255,140,70,0.25)');
  halo.addColorStop(1, 'rgba(255,140,70,0)');
  ctx.fillStyle = halo;
  ctx.fillRect(0, 80, 700, 420);
  ctx.fillStyle = '#ffd58a';
  ctx.beginPath();
  ctx.arc(250, 310, 42, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  drawKarst(ctx, t, 0.6, { storm });
  drawStormWall(ctx, t, Math.max(2.8, (landfallSec / 60) * 0.6), { intensity: 0.95 });
  drawSea(ctx, t, { storm, swellPitch: 2, lane: 27, flareLit: false, sunX: 250 });
  // Junks and lighthouse.
  drawJunk(ctx, 180, 462, 0.7, t, { sail: '#8f2f29', crew: true });
  drawJunk(ctx, 1030, 480, 0.55, t, { sail: '#b33a2e', crew: false, flip: true });
  drawLighthouse(ctx, 1110, 392, 0.8, t, { beam: true, flash });
  // Dock / ramp foreground.
  ctx.save();
  const ramp = ctx.createLinearGradient(0, 500, 0, 800);
  ramp.addColorStop(0, '#5a4634');
  ramp.addColorStop(0.2, '#3a2d24');
  ramp.addColorStop(1, '#1a1410');
  ctx.fillStyle = ramp;
  ctx.beginPath();
  ctx.moveTo(0, 560);
  ctx.lineTo(760, 520);
  ctx.lineTo(1280, 590);
  ctx.lineTo(1280, 800);
  ctx.lineTo(0, 800);
  ctx.closePath();
  ctx.fill();
  // Planks.
  ctx.strokeStyle = 'rgba(255,200,130,0.12)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 9; i += 1) {
    const y = 555 + i * 28;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(1280, y + 18);
    ctx.stroke();
  }
  // Dock edge highlight.
  ctx.strokeStyle = 'rgba(255,190,120,0.35)';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(0, 560);
  ctx.lineTo(760, 520);
  ctx.lineTo(1280, 590);
  ctx.stroke();
  ctx.restore();

  // Moored flying boat.
  drawMooredBoat(ctx, 790, 520, 1.15, t);
  // Crates, drums, lanterns.
  drawCrates(ctx, 360, 590, 1.25, t);
  drawCrates(ctx, 1120, 640, 1.1, t);
  // Fuel drums.
  for (let i = 0; i < 3; i += 1) {
    fillRound(ctx, 470 + i * 34, 574, 28, 44, 6, i === 1 ? '#d9482f' : '#c58b2b');
    strokeRound(ctx, 470 + i * 34, 574, 28, 44, 6, '#2a1c14', 2);
    ctx.fillStyle = 'rgba(7,23,34,0.35)';
    ctx.fillRect(474 + i * 34, 588, 20, 4);
  }
  // Mechanic Chu Tu on the ramp.
  drawMechanic(ctx, 600, 640, 1.55, t);
  // Stretcher being carried up the ramp.
  drawStretcher(ctx, 280, 650, 1.15, t);
  // Warm lanterns.
  for (const [lx, ly] of [[430, 520], [980, 540], [1180, 560]]) {
    ctx.save();
    ctx.shadowColor = '#ffb347';
    ctx.shadowBlur = 26;
    ctx.fillStyle = '#ffe0a0';
    ctx.beginPath();
    ctx.arc(lx, ly + Math.sin(t * 2 + lx) * 2, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  // Vignette.
  const vg = ctx.createRadialGradient(640, 420, 240, 640, 420, 820);
  vg.addColorStop(0, 'rgba(0,0,0,0)');
  vg.addColorStop(1, 'rgba(4,10,16,0.55)');
  ctx.fillStyle = vg;
  ctx.fillRect(0, 0, 1280, 800);
  void HORIZON_Y;
}
