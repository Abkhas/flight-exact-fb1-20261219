// LEAP C: landing mastery. Sink-energy damage, continuous stability, and the touchdown grade.
// A 640 fpm hard landing costs 17 gear and 29 hull (100 -> 83, 100 -> 71); a 176 fpm greaser costs 0.
import { FLARE_GATE, inGate } from './speedGates.js';

export function sinkEnergyDamage(sinkFpm, opts = {}) {
  const sink = Math.abs(Number(sinkFpm) || 0);
  const swellPhase = opts.swellPhase || 'MID';
  const floatSymmetry = opts.floatSymmetry ?? 100;
  const swellFactor = swellPhase === 'CREST' ? 1.15 : swellPhase === 'TROUGH' ? 0.9 : 1.0;
  const symmetryFactor = 1 + Math.max(0, 100 - floatSymmetry) / 200;
  const excess = Math.max(0, sink - 180);
  const energy = (excess / 100) ** 2;
  const gear = Math.round(energy * 0.8 * swellFactor * symmetryFactor);
  const hull = Math.round(energy * 1.37 * swellFactor * symmetryFactor);
  return { energy: Number(energy.toFixed(3)), gear, hull, total: gear + hull, swellFactor, symmetryFactor };
}

export function stabilityScore(input = {}) {
  const glideslopeError = Math.abs(input.glideslopeError ?? 0);
  const speedErrorKt = Math.abs(input.speedError ?? 0);
  const sink = Math.abs(input.sinkFpm ?? 0);
  const bank = Math.abs(input.bankDeg ?? 0);
  const gust = Math.abs(input.gustKt ?? 0);
  const downdraught = Math.abs(input.downdraught ?? 0);
  let score = 100;
  score -= Math.min(34, glideslopeError * 0.16);
  score -= Math.min(24, speedErrorKt * 2.6);
  score -= Math.min(26, Math.max(0, sink - 220) * 0.032);
  score -= Math.min(14, Math.max(0, bank - 8) * 0.55);
  score -= Math.min(10, gust * 0.16);
  score -= Math.min(18, downdraught * 0.035);
  score = Math.max(0, Math.min(100, Math.round(score)));
  return {
    score,
    label: score >= 60 ? 'STABLE' : 'UNSTABLE',
    stable: score >= 60,
    components: { glideslopeError, speedErrorKt, sink, bank, gust, downdraught },
  };
}

export function gradeLetter(grade) {
  switch (grade) {
    case 'GREASER': return 'S';
    case 'FIRM': return 'A';
    case 'HARD': return 'B';
    case 'BOUNCE': return 'C';
    case 'PORPOISE': return 'C';
    default: return 'F';
  }
}

export function gradeTouchdown(input = {}) {
  const sink = Math.abs(Number(input.sinkFpm) || 0);
  const speed = Number(input.speedKt) || 0;
  const offset = Math.abs(Number(input.offsetM) || 0);
  const crab = Math.abs(Number(input.crabDeg) || 0);
  const bank = Math.abs(Number(input.bankDeg) || 0);
  const floatSymmetry = Number(input.floatSymmetry ?? 100);
  const swellPhase = input.swellPhase || 'MID';
  const gearDown = input.gearDown !== false;
  const flapsDown = input.flapsDown !== false;
  const gate = input.gate || FLARE_GATE;
  const onSpeed = inGate(speed, gate);
  // The 72-84 kt gate is the approach gate; after the flare a greaser can touch down near 52 kt.
  const touchdownSpeedOk = speed >= 48 && speed <= gate.max + 8;
  const damage = sinkEnergyDamage(sink, { swellPhase, floatSymmetry });
  const notes = [];

  let grade = 'FIRM';
  let bounce = false;
  let porpoise = false;
  let waterLoop = false;
  let crash = false;

  if (crab > 14 || bank > 14 || floatSymmetry < 35) {
    waterLoop = true;
    crash = true;
    grade = 'CRASH';
    notes.push(crab > 14 ? 'CRAB LOOP' : bank > 14 ? 'WING DIG' : 'FLOAT DIG');
  } else if (sink > 980) {
    crash = true;
    grade = 'CRASH';
    notes.push('HULL BREACH');
  } else if (sink > 520) {
    grade = 'HARD';
    notes.push('HARD SINK');
  } else if (sink > 300 && (speed > gate.max + 4 || swellPhase === 'CREST')) {
    grade = 'BOUNCE';
    bounce = true;
    notes.push('BOUNCE');
  } else if (floatSymmetry < 62 || offset > 3.6) {
    grade = 'PORPOISE';
    porpoise = true;
    notes.push('PORPOISE');
  } else if (sink <= 180 && touchdownSpeedOk && offset <= 2.0 && crab <= 5 && floatSymmetry >= 80 && gearDown && flapsDown) {
    grade = 'GREASER';
    notes.push('SILK');
  } else if (sink <= 320 && touchdownSpeedOk && offset <= 3.0 && crab <= 8 && floatSymmetry >= 65 && gearDown) {
    grade = 'FIRM';
    notes.push('CLEAN');
  } else {
    grade = sink > 360 ? 'HARD' : 'FIRM';
    if (!touchdownSpeedOk) notes.push(speed < 48 ? 'SLOW' : 'HOT');
    if (!gearDown) notes.push('GEAR UP');
    if (!flapsDown) notes.push('FLAPS UP');
    if (offset > 3.0) notes.push('OFF LANE');
  }

  const letter = gradeLetter(grade);
  const baseScore = grade === 'GREASER' ? 40000 : grade === 'FIRM' ? 25000 : grade === 'HARD' ? 15000 : grade === 'BOUNCE' || grade === 'PORPOISE' ? 8000 : 0;
  return {
    grade,
    letter,
    sinkFpm: sink,
    speedKt: speed,
    offsetM: offset,
    crabDeg: crab,
    bankDeg: bank,
    floatSymmetry,
    swellPhase,
    onSpeed,
    touchdownSpeedOk,
    gearDown,
    flapsDown,
    damage,
    bounce,
    porpoise,
    waterLoop,
    crash,
    notes,
    score: baseScore,
    recoverable: bounce || porpoise,
  };
}

export function gradeColor(letter) {
  if (letter === 'S') return '#2e9e6b';
  if (letter === 'A') return '#1d7f8c';
  if (letter === 'B') return '#c58b2b';
  if (letter === 'C') return '#d9682f';
  return '#d9482f';
}
