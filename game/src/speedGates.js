// Speed gates. Sorties 1-8 use the 72-84 kt ring gate; sortie 9's clean cruise ring gate is 86-98 kt
// while its flare gate stays 72-84 kt. Landing always uses the 72-84 kt flare gate unless a refit
// widens it.
export const FLARE_GATE = { min: 72, max: 84 };

export function gateForSortie(sortieId, upgrades = {}) {
  const widen = upgrades.gate || 0;
  const ring = Number(sortieId) === 9 ? { min: 86, max: 98 } : { min: 72 - widen, max: 84 + widen };
  const landing = { min: 72 - widen, max: 84 + widen };
  return { ring, landing, center: (landing.min + landing.max) / 2 };
}

export function inGate(speed, gate) {
  return speed >= gate.min && speed <= gate.max;
}

export function speedError(speed, gate) {
  if (speed < gate.min) return speed - gate.min;
  if (speed > gate.max) return speed - gate.max;
  return 0;
}

export function gateStatus(speed, gate) {
  const err = speedError(speed, gate);
  if (err === 0) return { ok: true, label: 'ON SPEED', color: '#7bd88f', error: 0 };
  if (err < 0) return { ok: false, label: 'TOO SLOW', color: '#f0654b', error: err };
  return { ok: false, label: 'TOO FAST', color: '#f0654b', error: err };
}

export function ringGate(sortieId, upgrades) {
  return gateForSortie(sortieId, upgrades).ring;
}

export function landingGate(sortieId, upgrades) {
  return gateForSortie(sortieId, upgrades).landing;
}
