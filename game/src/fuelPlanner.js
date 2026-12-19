// Fuel burn, range and bingo reserve. 900 kg tank: 25% = 222 kg (roughly), 95% = 855 kg (+633 kg).
import { TUNING } from './config.js';

export function fuelPct(fuelKg, tankKg = TUNING.fullTankKg) {
  return Math.max(0, Math.min(100, Math.round((fuelKg / Math.max(1, tankKg)) * 100)));
}

export function rangeNm(fuelKg) {
  return Math.max(0, fuelKg * 0.195);
}

export function burnFuel(state, dt, upgrades = {}) {
  const throttle = Math.max(0, Math.min(100, state.throttle));
  const burnFactor = Math.max(0.5, 1 + (upgrades.burnPct || 0) / 100);
  const flow = (0.22 + 0.72 * (throttle / 100)) * 0.92 * burnFactor;
  const burned = Math.min(state.fuelKg, flow * dt);
  state.fuelKg = Math.max(0, state.fuelKg - burned);
  state.fuelUsed = (state.fuelUsed || 0) + burned;
  return burned;
}

export function bingoInfo(state) {
  const threshold = 100 + (state.upgrades?.reserve || 0);
  const pct = fuelPct(state.fuelKg, state.tankKg || TUNING.fullTankKg);
  return {
    bingo: state.fuelKg <= threshold,
    threshold,
    pct,
    fuelKg: Math.round(state.fuelKg),
    rangeNm: Number(rangeNm(state.fuelKg).toFixed(1)),
  };
}

export function addFuel(state, kg) {
  const tank = state.tankKg || TUNING.fullTankKg;
  state.fuelKg = Math.max(0, Math.min(tank, state.fuelKg + kg));
  return state.fuelKg;
}

export function setFuelPct(state, pct) {
  const tank = state.tankKg || TUNING.fullTankKg;
  state.fuelKg = Math.max(0, Math.min(tank, (tank * pct) / 100));
  return state.fuelKg;
}

export function fuelFlowKgMin(state, upgrades = {}) {
  const burnFactor = Math.max(0.5, 1 + (upgrades.burnPct || 0) / 100);
  return (0.22 + 0.72 * (state.throttle / 100)) * 0.92 * burnFactor * 60;
}

// Fuel the current throttle will burn over the remaining route. BINGO FUEL prices its
// options as total burn to touchdown, so the decision deducts only the part the flight
// model has not already counted.
export function estimateRemainingBurn(state) {
  const remainingNm = Math.max(0, (state.routeTotalNm || 0) - (state.routeNm || 0));
  const speed = Math.max(1, state.speed || 80);
  const timeMin = (remainingNm / speed) * 60;
  return fuelFlowKgMin(state, state.upgrades || {}) * timeMin;
}
