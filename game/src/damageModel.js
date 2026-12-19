// Airframe damage. Landing damage hits gear and hull; float damage is tracked separately.
import { gradeTouchdown } from './landingGrader.js';

export function applyDamage(state, damage = {}) {
  const gear = Math.max(0, damage.gear || 0);
  const hull = Math.max(0, damage.hull || 0);
  state.hull = Math.max(0, (state.hull ?? 100) - hull);
  state.floatL = Math.max(0, (state.floatL ?? 100) - (damage.floatL ?? hull * 0.35));
  state.floatR = Math.max(0, (state.floatR ?? 100) - (damage.floatR ?? hull * 0.35));
  state.engineR = Math.max(0, (state.engineR ?? 100) - (damage.engineR ?? gear * 0.25));
  state.airframe = Math.max(0, Math.round((state.hull + state.floatL + state.floatR + state.engineL + state.engineR) / 5));
  state.totalDamage = (state.totalDamage || 0) + gear + hull;
  return state;
}

export function applyLandingDamage(state, result) {
  if (!result || !result.damage) return state;
  let damage = { ...result.damage };
  if (state.hardRisk) {
    damage = {
      gear: Math.round(damage.gear * 1.35),
      hull: Math.round(damage.hull * 1.35),
    };
  }
  applyDamage(state, damage);
  return state;
}

export function airframePct(state) {
  if (typeof state.airframe === 'number') return Math.max(0, Math.min(100, Math.round(state.airframe)));
  return Math.max(0, Math.min(100, Math.round((state.hull + state.floatL + state.floatR + state.engineL + state.engineR) / 5)));
}

export function isAirframeLost(state) {
  return airframePct(state) <= 0;
}

export function damageLabel(state) {
  return `AIRFRAME ${airframePct(state)}%`;
}

export function simulateHardLanding(sinkFpm, opts = {}) {
  return gradeTouchdown({ sinkFpm, speedKt: 74, offsetM: 1.0, crabDeg: 2, floatSymmetry: 100, swellPhase: 'MID', gearDown: true, flapsDown: true, ...opts });
}
