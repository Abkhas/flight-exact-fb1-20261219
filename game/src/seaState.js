// Sea state per lane: swell height, period, direction, phase, and lane-light pitch.
// Crests and troughs change landing damage and the flare-path lights.
export function createSeaState(swell = {}, lane = 27, phaseOffset = 0.0) {
  return {
    height: swell.height ?? 1.8,
    period: swell.period ?? 7.0,
    dir: swell.dir ?? 276,
    lane,
    phaseOffset,
  };
}

export function swellPhaseRaw(sea, t, lane = sea.lane) {
  const period = Math.max(1, sea.period || 7);
  const laneShift = (Number(lane) % 13) * 0.037;
  let p = (t / period + laneShift + (sea.phaseOffset || 0)) % 1;
  if (p < 0) p += 1;
  return p;
}

export function swellPhaseAt(sea, t, lane = sea.lane) {
  const phase = swellPhaseRaw(sea, t, lane);
  const angle = phase * Math.PI * 2;
  const cos = Math.cos(angle);
  const heightM = (sea.height || 0) * 0.5 * cos;
  const label = cos > 0.35 ? 'CREST' : cos < -0.35 ? 'TROUGH' : 'MID';
  const pitchDeg = Math.sin(angle) * 5.5;
  const damageFactor = label === 'CREST' ? 1.15 : label === 'TROUGH' ? 0.9 : 1.0;
  return { phase, cos, heightM, label, pitchDeg, damageFactor };
}

export function laneLightPitch(sea, t, lane = sea.lane) {
  return swellPhaseAt(sea, t, lane).pitchDeg;
}

export function swellSummary(sea, t, lane = sea.lane) {
  const p = swellPhaseAt(sea, t, lane);
  return {
    height: sea.height,
    period: sea.period,
    dir: sea.dir,
    label: p.label,
    heightM: Number(p.heightM.toFixed(1)),
    pitchDeg: Number(p.pitchDeg.toFixed(1)),
  };
}

export function swellDamageMultiplier(phase) {
  if (phase === 'CREST') return 1.15;
  if (phase === 'TROUGH') return 0.9;
  return 1.0;
}
