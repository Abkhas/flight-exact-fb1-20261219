// Bottom brass instrument panel: six annunciators, six dials, throttle quadrant and key strip.
import { COLORS, FONTS, BOTTOM_Y, BOTTOM_H, KEYS } from './config.js';
import { fillRound, strokeRound, text, drawBar, clamp } from './drawUtils.js';
import { drawDial } from './dialRenderer.js';
import { fuelPct } from './fuelPlanner.js';
import { engineStatus } from './engineHealth.js';

const ANNUNCIATORS = [
  { id: 'gear', label: 'GEAR', color: COLORS.green },
  { id: 'flaps', label: 'FLAPS', color: COLORS.green },
  { id: 'lt', label: 'LT', color: COLORS.amber },
  { id: 'lowFuel', label: 'LOW FUEL', color: COLORS.red2 },
  { id: 'stall', label: 'STALL', color: COLORS.red2 },
  { id: 'hotEng', label: 'HOT ENG', color: COLORS.red2 },
];

function drawAnnunciator(ctx, x, y, w, h, label, color, lit, pulse = 1) {
  ctx.save();
  fillRound(ctx, x, y, w, h, 5, lit ? color : '#0a1822');
  if (lit) {
    ctx.shadowColor = color;
    ctx.shadowBlur = 14 * pulse;
  }
  strokeRound(ctx, x, y, w, h, 5, lit ? '#fff3d0' : 'rgba(185,138,62,0.55)', lit ? 2 : 1.5);
  ctx.restore();
  text(ctx, label, x + w / 2, y + h / 2 + 4, {
    size: 11,
    font: FONTS.mono,
    color: lit ? '#071722' : 'rgba(244,230,200,0.42)',
    align: 'center',
    weight: 'bold',
  });
}

export function instrumentSnapshot(state) {
  const pct = state.fuelPctOverride ?? fuelPct(state.fuelKg ?? 0, state.tankKg ?? 900);
  const eng = engineStatus(state);
  return {
    speed: state.speed ?? 0,
    altitude: state.altitude ?? 0,
    heading: ((state.heading ?? 0) % 360 + 360) % 360,
    sink: state.sinkFpm ?? 0,
    fuelPct: pct,
    fuelKg: Math.round(state.fuelKg ?? 0),
    throttle: Math.round(state.throttle ?? 0),
    cool: state.coolOverride ?? Math.round(clamp(120 - (state.engineTemp ?? 62), 0, 100)),
    engineHealth: state.engineROverride ?? Math.round(state.engineR ?? 100),
    gearDown: Boolean(state.gearDown),
    flapsDown: Boolean(state.flapsDown),
    flareLit: Boolean(state.flareLit || (state.flareTimer || 0) > 0),
    stall: Boolean(state.stall),
    hotEng: Boolean(state.engineHot || (state.engineTemp ?? 62) > 108),
    lowFuel: pct <= 20,
  };
}

export function drawInstrumentPanel(ctx, t, state, opts = {}) {
  const snap = instrumentSnapshot(state);
  const y0 = BOTTOM_Y;
  const h = BOTTOM_H;

  // Panel body.
  const g = ctx.createLinearGradient(0, y0, 0, y0 + h);
  g.addColorStop(0, '#0e2230');
  g.addColorStop(0.5, '#091823');
  g.addColorStop(1, '#050e16');
  ctx.fillStyle = g;
  ctx.fillRect(0, y0, 1280, h);

  // Brass top rail.
  const rail = ctx.createLinearGradient(0, y0, 0, y0 + 10);
  rail.addColorStop(0, '#f0c97a');
  rail.addColorStop(0.5, '#b98a3e');
  rail.addColorStop(1, '#5e421d');
  ctx.fillStyle = rail;
  ctx.fillRect(0, y0, 1280, 7);
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.fillRect(0, y0 + 7, 1280, 2);
  // Worn brass rivets and panel scuffs.
  for (let x = 34; x < 1280; x += 74) {
    ctx.fillStyle = 'rgba(255,225,160,0.38)';
    ctx.beginPath();
    ctx.arc(x, y0 + 3.4, 1.5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.save();
  ctx.strokeStyle = 'rgba(255,225,170,0.055)';
  ctx.lineWidth = 1.2;
  for (const [ax, ay, bx, by] of [[262, 612, 284, 626], [462, 748, 490, 738], [842, 616, 870, 606], [1004, 742, 1022, 728], [706, 632, 722, 640]]) {
    ctx.beginPath();
    ctx.moveTo(ax, ay);
    ctx.lineTo(bx, by);
    ctx.stroke();
  }
  ctx.restore();

  // Subtle vertical panel seams.
  ctx.strokeStyle = 'rgba(185,138,62,0.12)';
  ctx.lineWidth = 1;
  for (const x of [250, 1008]) {
    ctx.beginPath();
    ctx.moveTo(x, y0 + 12);
    ctx.lineTo(x, y0 + 158);
    ctx.stroke();
  }

  // Annunciators, 2 columns x 3 rows.
  const litMap = {
    gear: snap.gearDown,
    flaps: snap.flapsDown,
    lt: snap.flareLit,
    lowFuel: snap.lowFuel,
    stall: snap.stall,
    hotEng: snap.hotEng,
  };
  const pulse = 0.72 + 0.28 * Math.sin(t * 7);
  for (let i = 0; i < ANNUNCIATORS.length; i += 1) {
    const a = ANNUNCIATORS[i];
    const col = i % 2;
    const row = Math.floor(i / 2);
    drawAnnunciator(ctx, 16 + col * 108, y0 + 22 + row * 42, 102, 32, a.label, a.color, litMap[a.id], pulse);
  }
  text(ctx, 'ANNUNCIATORS', 122, y0 + 158, { size: 8, font: FONTS.mono, color: 'rgba(244,230,200,0.4)', align: 'center', weight: 'bold' });

  // Six brass dials.
  const dials = [
    { cx: 300, label: 'AIRSPEED', value: snap.speed, min: 0, max: 140, unit: 'KT', green: [72, 84], redline: 108, accent: COLORS.red },
    { cx: 424, label: 'ALTIMETER', value: snap.altitude, min: 0, max: 2000, unit: 'FT', accent: COLORS.red },
    { cx: 548, label: 'HEADING', value: snap.heading, min: 0, max: 360, unit: 'DEG', accent: COLORS.red },
    { cx: 672, label: 'VERT SPEED', value: snap.sink, min: -1000, max: 1000, unit: 'FPM', accent: COLORS.red },
    { cx: 796, label: 'FUEL', value: snap.fuelPct, min: 0, max: 100, unit: '%', accent: COLORS.red, green: [20, 100] },
    { cx: 920, label: 'COOL', value: snap.cool, min: 0, max: 100, unit: '%', accent: COLORS.red, green: [30, 100] },
  ];
  for (const d of dials) {
    drawDial(ctx, d.cx, y0 + 82, 43, { ...d, size: 1 });
  }
  // Small digital fuel/cool readouts under dials.
  text(ctx, `FUEL ${snap.fuelPct}% · ${snap.fuelKg}KG`, 796, y0 + 146, { size: 9, font: FONTS.mono, color: COLORS.amber2, align: 'center', weight: 'bold' });
  text(ctx, `COOL ${snap.cool}% · ENG ${snap.engineHealth}%`, 920, y0 + 146, { size: 9, font: FONTS.mono, color: COLORS.amber2, align: 'center', weight: 'bold' });

  // Throttle quadrant.
  const qx = 1030;
  const qy = y0 + 20;
  const qw = 234;
  const qh = 128;
  fillRound(ctx, qx, qy, qw, qh, 8, '#0b1c28');
  strokeRound(ctx, qx, qy, qw, qh, 8, 'rgba(185,138,62,0.65)', 2);
  text(ctx, 'THROTTLE', qx + 14, qy + 22, { size: 11, font: FONTS.mono, color: COLORS.amber2, weight: 'bold' });
  text(ctx, `${snap.throttle}%`, qx + qw - 14, qy + 30, { size: 28, font: FONTS.display, color: COLORS.amber, align: 'right' });
  // Slot.
  const sx = qx + 22;
  const sy = qy + 64;
  const sw = qw - 44;
  drawBar(ctx, sx, sy, sw, 10, snap.throttle / 100, { bg: '#061018', fill: COLORS.amber, r: 5, stroke: 'rgba(185,138,62,0.45)' });
  // Lever knob.
  const kx = sx + (snap.throttle / 100) * sw;
  ctx.save();
  ctx.shadowColor = '#ffb347';
  ctx.shadowBlur = 12;
  fillRound(ctx, kx - 9, sy - 12, 18, 34, 5, '#f4e6c8');
  strokeRound(ctx, kx - 9, sy - 12, 18, 34, 5, '#3a2814', 2);
  ctx.restore();
  ctx.fillStyle = COLORS.red;
  ctx.fillRect(kx - 9, sy + 2, 18, 5);
  // Tick labels.
  for (let i = 0; i <= 4; i += 1) {
    const tx = sx + (i / 4) * sw;
    text(ctx, String(i * 25), tx, sy + 28, { size: 8, font: FONTS.mono, color: 'rgba(244,230,200,0.5)', align: i === 0 ? 'left' : i === 4 ? 'right' : 'center' });
  }
  text(ctx, 'R / F', qx + qw - 14, qy + 110, { size: 9, font: FONTS.mono, color: COLORS.muted, align: 'right' });
  text(ctx, 'BRAKES B', qx + 14, qy + 110, { size: 9, font: FONTS.mono, color: state.brakes ? COLORS.red2 : COLORS.muted, weight: 'bold' });

  // Key strip.
  const ky = y0 + 162;
  fillRound(ctx, 12, ky, 1256, 30, 6, '#061018');
  strokeRound(ctx, 12, ky, 1256, 30, 6, 'rgba(185,138,62,0.4)', 1.5);
  const strip = 'W/S PITCH · A/D ROLL · R/F THROTTLE · SPACE FLARE · 1/2 DECIDE · 1/2/3 PICK · C VIEW · G GEAR · L FLAPS · B BRAKES · M CHART · P PAUSE · ENTER CONFIRM · R RETRY · S SEED · ESC HANGAR';
  text(ctx, strip, 640, ky + 19, { size: 9.6, font: FONTS.mono, color: 'rgba(244,230,200,0.82)', align: 'center', weight: 'bold' });
  void KEYS;
}
