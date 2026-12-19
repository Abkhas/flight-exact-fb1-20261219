// Chase camera with bank lag and shake, plus the hand-drawn cream/red twin flying boat Hai Au 07.
import { COLORS, FONTS } from './config.js';
import { clamp, fillRound, strokeRound, text } from './drawUtils.js';
import { drawSpray, drawPropWash } from './rainAndSpray.js';

export function createChaseCamera() {
  return { roll: 0, x: 0, y: 0, shakeX: 0, shakeY: 0, planeX: 640, planeY: 398, zoom: 1 };
}

export function updateChaseCamera(cam, state, dt) {
  const targetRoll = (state.bank || 0) * 0.18;
  cam.roll += (targetRoll - cam.roll) * Math.min(1, dt * 2.6);
  const targetX = (state.bank || 0) * 1.15;
  cam.x += (targetX - cam.x) * Math.min(1, dt * 3.2);
  const shake = state.shake || 0;
  cam.shakeX = Math.sin(state.t * 37.1) * shake * 7 + Math.sin(state.t * 53.7) * shake * 3;
  cam.shakeY = Math.cos(state.t * 41.3) * shake * 5 + Math.sin(state.t * 29.1) * shake * 2;
  cam.planeX = 640 + cam.x + cam.shakeX;
  cam.planeY = 398 + Math.sin(state.t * 1.6) * 2 + cam.shakeY - clamp((state.sinkFpm || 0) * 0.012, -6, 8);
  cam.zoom = 1 + clamp((state.speed - 80) * 0.0012, -0.04, 0.06);
  return cam;
}

function drawFloat(ctx, x, y, opts = {}) {
  const { damaged = 0, side = 1 } = opts;
  ctx.save();
  // Struts.
  ctx.strokeStyle = '#4a3a2a';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(x - 12 * side, y - 22);
  ctx.lineTo(x - 6 * side, y - 4);
  ctx.moveTo(x + 12 * side, y - 22);
  ctx.lineTo(x + 6 * side, y - 4);
  ctx.stroke();
  // Pontoon.
  const g = ctx.createLinearGradient(0, y - 8, 0, y + 18);
  g.addColorStop(0, '#f4e6c8');
  g.addColorStop(0.45, '#e8d4ac');
  g.addColorStop(1, '#b98a3e');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.moveTo(x - 16, y - 6);
  ctx.quadraticCurveTo(x - 20, y + 8, x - 8, y + 16);
  ctx.lineTo(x + 8, y + 16);
  ctx.quadraticCurveTo(x + 20, y + 8, x + 16, y - 6);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#3a2a20';
  ctx.lineWidth = 2.4;
  ctx.stroke();
  // Red bow.
  ctx.fillStyle = '#d9482f';
  ctx.beginPath();
  ctx.moveTo(x - 16, y - 6);
  ctx.lineTo(x + 16, y - 6);
  ctx.lineTo(x + 12, y + 2);
  ctx.lineTo(x - 12, y + 2);
  ctx.closePath();
  ctx.fill();
  // Damage mark.
  if (damaged > 0.25) {
    ctx.strokeStyle = '#3a2a20';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x - 6, y + 4);
    ctx.lineTo(x + 2, y + 10);
    ctx.lineTo(x + 8, y + 5);
    ctx.stroke();
    if (damaged > 0.5) {
      ctx.fillStyle = 'rgba(20,20,20,0.55)';
      ctx.beginPath();
      ctx.arc(x - 4, y + 8, 4, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}

function drawEngine(ctx, x, y, t, opts = {}) {
  const { health = 100, side = 1 } = opts;
  ctx.save();
  // Nacelle.
  const g = ctx.createLinearGradient(0, y - 18, 0, y + 14);
  g.addColorStop(0, '#fbf3df');
  g.addColorStop(0.55, '#e6d3aa');
  g.addColorStop(1, '#a8793a');
  fillRound(ctx, x - 20, y - 16, 40, 32, 12, g);
  strokeRound(ctx, x - 20, y - 16, 40, 32, 12, '#3a2a20', 2.6);
  // Red cowl ring.
  ctx.fillStyle = '#d9482f';
  ctx.beginPath();
  ctx.ellipse(x, y - 14, 19, 8, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#3a2a20';
  ctx.lineWidth = 2;
  ctx.stroke();
  // Prop blur.
  const spin = t * 34 + (side > 0 ? 0 : 1.7);
  ctx.save();
  ctx.globalAlpha = 0.32 + (health < 60 ? 0.15 : 0);
  ctx.fillStyle = '#fff4d8';
  ctx.beginPath();
  ctx.ellipse(x, y - 24, 46, 13, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#fff8e8';
  ctx.lineWidth = 2.2;
  for (let i = 0; i < 3; i += 1) {
    const a = spin + (i * Math.PI * 2) / 3;
    ctx.beginPath();
    ctx.ellipse(x + Math.cos(a) * 22, y - 24 + Math.sin(a) * 4, 20, 4, a, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();
  // Spinner.
  ctx.fillStyle = '#f4e6c8';
  ctx.beginPath();
  ctx.arc(x, y - 24, 6, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#3a2a20';
  ctx.lineWidth = 1.8;
  ctx.stroke();
  // Exhaust stain.
  ctx.fillStyle = 'rgba(30,24,20,0.35)';
  ctx.beginPath();
  ctx.ellipse(x + 12 * side, y + 8, 8, 4, 0.3, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export function drawFlyingBoat(ctx, x, y, scale, rollDeg, opts = {}) {
  const { t = 0, floatL = 100, floatR = 100, engineR = 100, controlRoll = 0, bank = 0, shadow = true } = opts;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);

  // Soft shadow on the water below.
  if (shadow) {
    ctx.save();
    ctx.globalAlpha = 0.28;
    ctx.fillStyle = '#03131d';
    ctx.beginPath();
    ctx.ellipse(0, 86, 150, 24, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  ctx.rotate((rollDeg * Math.PI) / 180);

  // Tailplane.
  ctx.save();
  ctx.translate(0, 62);
  ctx.rotate((controlRoll * 0.05));
  fillRound(ctx, -68, -8, 136, 18, 6, '#f4e6c8');
  strokeRound(ctx, -68, -8, 136, 18, 6, '#3a2a20', 2.6);
  ctx.fillStyle = '#d9482f';
  fillRound(ctx, -68, -8, 26, 18, 6, '#d9482f');
  fillRound(ctx, 42, -8, 26, 18, 6, '#d9482f');
  ctx.restore();

  // Vertical fin.
  ctx.beginPath();
  ctx.moveTo(-16, 74);
  ctx.lineTo(-8, 24);
  ctx.lineTo(8, 24);
  ctx.lineTo(16, 74);
  ctx.closePath();
  ctx.fillStyle = '#d9482f';
  ctx.fill();
  ctx.strokeStyle = '#3a2a20';
  ctx.lineWidth = 2.6;
  ctx.stroke();
  ctx.fillStyle = '#f4e6c8';
  ctx.beginPath();
  ctx.moveTo(-10, 58);
  ctx.lineTo(-7, 34);
  ctx.lineTo(7, 34);
  ctx.lineTo(10, 58);
  ctx.closePath();
  ctx.fill();
  text(ctx, '07', 0, 53, { size: 15, font: FONTS.display, color: '#17384b', align: 'center' });

  // Fuselage boat hull.
  const hull = ctx.createLinearGradient(-28, 0, 34, 0);
  hull.addColorStop(0, '#fff5df');
  hull.addColorStop(0.5, '#f4e6c8');
  hull.addColorStop(1, '#c9a568');
  ctx.beginPath();
  ctx.moveTo(0, -96);
  ctx.bezierCurveTo(26, -82, 30, -30, 28, 18);
  ctx.bezierCurveTo(26, 52, 18, 76, 0, 82);
  ctx.bezierCurveTo(-18, 76, -26, 52, -28, 18);
  ctx.bezierCurveTo(-30, -30, -26, -82, 0, -96);
  ctx.closePath();
  ctx.fillStyle = hull;
  ctx.fill();
  ctx.strokeStyle = '#3a2a20';
  ctx.lineWidth = 3;
  ctx.stroke();

  // Red rescue cheatline.
  ctx.strokeStyle = '#d9482f';
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.moveTo(-22, -20);
  ctx.quadraticCurveTo(0, -8, 22, -20);
  ctx.stroke();
  ctx.strokeStyle = '#f4e6c8';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(-22, -14);
  ctx.quadraticCurveTo(0, -2, 22, -14);
  ctx.stroke();

  // Cockpit canopy.
  fillRound(ctx, -13, -78, 26, 28, 9, '#17384b');
  strokeRound(ctx, -13, -78, 26, 28, 9, '#3a2a20', 2.2);
  ctx.fillStyle = 'rgba(255,190,110,0.55)';
  ctx.beginPath();
  ctx.moveTo(-9, -74);
  ctx.lineTo(6, -74);
  ctx.lineTo(1, -62);
  ctx.lineTo(-9, -62);
  ctx.closePath();
  ctx.fill();
  // Fuselage windows.
  for (let i = 0; i < 4; i += 1) {
    fillRound(ctx, -5, -4 + i * 13, 10, 7, 2.5, '#17384b');
  }

  // High wing.
  ctx.save();
  ctx.translate(0, -8);
  const wing = ctx.createLinearGradient(0, -12, 0, 16);
  wing.addColorStop(0, '#fff5df');
  wing.addColorStop(1, '#d9c08c');
  ctx.beginPath();
  ctx.moveTo(-176, 2);
  ctx.quadraticCurveTo(-150, -12, -80, -10);
  ctx.lineTo(80, -10);
  ctx.quadraticCurveTo(150, -12, 176, 2);
  ctx.quadraticCurveTo(150, 18, 80, 16);
  ctx.lineTo(-80, 16);
  ctx.quadraticCurveTo(-150, 18, -176, 2);
  ctx.closePath();
  ctx.fillStyle = wing;
  ctx.fill();
  ctx.strokeStyle = '#3a2a20';
  ctx.lineWidth = 3;
  ctx.stroke();
  // Red wing tips.
  ctx.fillStyle = '#d9482f';
  ctx.beginPath();
  ctx.moveTo(-176, 2);
  ctx.quadraticCurveTo(-160, -8, -140, -8);
  ctx.lineTo(-140, 14);
  ctx.quadraticCurveTo(-160, 14, -176, 2);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(176, 2);
  ctx.quadraticCurveTo(160, -8, 140, -8);
  ctx.lineTo(140, 14);
  ctx.quadraticCurveTo(160, 14, 176, 2);
  ctx.closePath();
  ctx.fill();
  // Wing stripe.
  ctx.strokeStyle = '#d9482f';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(-132, 2);
  ctx.lineTo(-40, 2);
  ctx.moveTo(40, 2);
  ctx.lineTo(132, 2);
  ctx.stroke();
  // Ailerons deflected with roll.
  ctx.strokeStyle = '#3a2a20';
  ctx.lineWidth = 2.2;
  const aileron = controlRoll * 4;
  ctx.beginPath();
  ctx.moveTo(-132, 15);
  ctx.lineTo(-92, 15 - aileron);
  ctx.moveTo(92, 15 + aileron);
  ctx.lineTo(132, 15);
  ctx.stroke();
  // Rescue star.
  ctx.fillStyle = '#17384b';
  ctx.beginPath();
  ctx.arc(0, 2, 9, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#f4e6c8';
  ctx.beginPath();
  for (let i = 0; i < 5; i += 1) {
    const a = -Math.PI / 2 + (i * Math.PI * 2) / 5;
    const r1 = 5.5;
    const r2 = 2.4;
    const px = Math.cos(a) * r1;
    const py = 2 + Math.sin(a) * r1;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
    const a2 = a + Math.PI / 5;
    ctx.lineTo(Math.cos(a2) * r2, 2 + Math.sin(a2) * r2);
  }
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // Engines.
  drawEngine(ctx, -92, -14, t, { health: 100, side: -1 });
  drawEngine(ctx, 92, -14, t, { health: engineR, side: 1 });

  // Floats.
  drawFloat(ctx, -102, 42, { damaged: (100 - floatL) / 100, side: -1 });
  drawFloat(ctx, 102, 42, { damaged: (100 - floatR) / 100, side: 1 });

  // Float struts to wing.
  ctx.strokeStyle = '#4a3a2a';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(-86, 18);
  ctx.lineTo(-102, 36);
  ctx.moveTo(-118, 18);
  ctx.lineTo(-102, 36);
  ctx.moveTo(86, 18);
  ctx.lineTo(102, 36);
  ctx.moveTo(118, 18);
  ctx.lineTo(102, 36);
  ctx.stroke();

  // Prop wash arcs.
  drawPropWash(ctx, -92, -38, t, { radius: 44, alpha: 0.34 });
  drawPropWash(ctx, 92, -38, t, { radius: 44, alpha: 0.34 });

  // Spray from the floats.
  drawSpray(ctx, -96, 56, t, { intensity: 0.9, bank });
  drawSpray(ctx, 96, 56, t + 0.4, { intensity: 0.9, bank });

  // Damage smoke from a weak float or engine.
  if (floatL < 55) {
    for (let i = 0; i < 4; i += 1) {
      const life = ((t * 0.8 + i * 0.25) % 1);
      ctx.save();
      ctx.globalAlpha = (1 - life) * 0.28;
      ctx.fillStyle = '#1a1a1a';
      ctx.beginPath();
      ctx.arc(-112 - life * 26, 40 - life * 34, 5 + life * 10, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }
  ctx.restore();
}

export function drawAircraftShadow(ctx, x, y, scale, rollDeg) {
  ctx.save();
  ctx.translate(x, y + 90);
  ctx.rotate((rollDeg * Math.PI) / 180);
  ctx.scale(scale, scale * 0.34);
  ctx.globalAlpha = 0.22;
  ctx.fillStyle = '#03131d';
  ctx.beginPath();
  ctx.ellipse(0, 0, 150, 42, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export function drawPlaneLabel(ctx, x, y, label = 'HAI AU 07') {
  fillRound(ctx, x - 44, y - 12, 88, 20, 6, 'rgba(7,23,34,0.78)');
  text(ctx, label, x, y + 3, { size: 10, font: FONTS.mono, color: COLORS.amber2, align: 'center', weight: 'bold' });
}
