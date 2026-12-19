// Decision state and log. Decisions are opened once per trigger, chosen with 1/2, and applied.
import { BINGO_FUEL, GO_AROUND, optionByKey } from './bingoDecision.js';
import { dropNextRings } from './ringThreading.js';
import { applyGoAround, applyContinueHardRisk } from './flightModel.js';
import { estimateRemainingBurn } from './fuelPlanner.js';

export function openDecision(state, id, meta = {}) {
  if (state.decision && !state.decision.resolved) return state.decision;
  const template = id === 'goAround' ? GO_AROUND : BINGO_FUEL;
  state.decision = {
    ...template,
    openedAt: state.t,
    meta: { ...meta },
    resolved: false,
    chosen: null,
  };
  return state.decision;
}

export function resolveDecision(state, key) {
  const d = state.decision;
  if (!d || d.resolved) return null;
  const opt = optionByKey(d, key);
  if (!opt) return null;
  const effects = opt.effects || {};
  const applied = { dropRings: 0, landfallBonusSec: 0, landfallPenaltySec: 0, fuelKg: 0, burnKg: 0, spareKg: 0 };
  if (d.id === 'bingo') {
    if (effects.dropRings) applied.dropRings = dropNextRings(state, effects.dropRings);
    if (effects.landfallBonusSec) {
      state.landfallBonusSec = (state.landfallBonusSec || 0) + effects.landfallBonusSec;
      applied.landfallBonusSec = effects.landfallBonusSec;
    }
    if (effects.landfallPenaltySec) {
      state.landfallPenaltySec = (state.landfallPenaltySec || 0) + effects.landfallPenaltySec;
      applied.landfallPenaltySec = effects.landfallPenaltySec;
    }
    if (effects.burnKg) {
      const before = state.fuelKg;
      const remainingBurn = estimateRemainingBurn(state);
      const immediate = Math.max(0, effects.burnKg - remainingBurn);
      state.fuelKg = Math.max(0, state.fuelKg - immediate);
      applied.fuelKg = -Math.round(immediate);
      applied.burnKg = effects.burnKg;
      applied.spareKg = Math.round(Math.max(0, before - effects.burnKg));
    }
  } else if (d.id === 'goAround') {
    if (effects.goAround) {
      applyGoAround(state);
      applied.fuelKg = effects.fuelKg;
      applied.landfallPenaltySec = effects.landfallPenaltySec;
      state.landfallPenaltySec = (state.landfallPenaltySec || 0) + effects.landfallPenaltySec;
    }
    if (effects.hardRisk) {
      applyContinueHardRisk(state);
      applied.hardRisk = true;
    }
  }
  d.resolved = true;
  d.chosen = opt.key;
  const entry = {
    id: d.id,
    title: d.title,
    key: opt.key,
    label: opt.label,
    price: opt.price,
    ev: opt.ev,
    t: Number(state.t.toFixed(2)),
    sortieId: state.sortieId,
    applied,
  };
  state.decisionLog.push(entry);
  return entry;
}

export function decisionActive(state) {
  return Boolean(state.decision && !state.decision.resolved);
}

export function decisionLogSummary(state) {
  return (state.decisionLog || []).map((d) => `${d.title}: ${d.key} ${d.label} (${d.price})`);
}
