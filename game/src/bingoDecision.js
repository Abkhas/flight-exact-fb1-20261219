// Priced decisions. Every option carries an explicit price and an expected-value note.
// BINGO FUEL burns real fuel: STRAIGHT IN burns 38 kg, drops the next 2 rings (-12000) and
// saves 30 s of storm clock; PRESS ON burns 43 kg, keeps the rings (+12000) and loses 30 s.
// Spare after = fuel left - burn; dry = lose. GO AROUND costs 25 kg + 90 s.
import { TUNING } from './config.js';

const RING_BONUS = TUNING.ringBonus;

export const BINGO_FUEL = {
  id: 'bingo',
  title: 'BINGO FUEL',
  prompt: 'FUEL LOW — STRAIGHT IN OR PRESS ON?',
  options: [
    {
      key: 1,
      label: 'STRAIGHT IN',
      price: 'BURN 38KG',
      detail: 'Cuts the corner. Burns 38 kg. Drops next 2 rings. +30s landfall.',
      effects: { burnKg: 38, dropRings: 2, landfallBonusSec: 30 },
      ev: -2 * RING_BONUS,
    },
    {
      key: 2,
      label: 'PRESS ON',
      price: 'BURN 43KG',
      detail: 'Flies the rings. Burns 43 kg. Keeps every ring. -30s landfall.',
      effects: { burnKg: 43, dropRings: 0, landfallPenaltySec: 30 },
      ev: 2 * RING_BONUS,
    },
  ],
};

export const GO_AROUND = {
  id: 'goAround',
  title: 'GO AROUND?',
  prompt: 'SINKING HARD — GO AROUND OR CONTINUE?',
  options: [
    {
      key: 1,
      label: 'GO AROUND',
      price: '25KG · 90S',
      detail: 'Climb out, reset the approach. Costs 25 kg fuel and 90 s of landfall clock.',
      effects: { fuelKg: -TUNING.goAroundFuelKg, landfallPenaltySec: TUNING.goAroundSec, goAround: true },
      ev: -9000,
    },
    {
      key: 2,
      label: 'CONTINUE',
      price: 'HARD RISK',
      detail: 'Keep the approach. Hard sink does 35% more gear and hull damage.',
      effects: { hardRisk: true },
      ev: -4000,
    },
  ],
};

export function decisionById(id) {
  return id === 'goAround' ? GO_AROUND : BINGO_FUEL;
}

export function optionByKey(decision, key) {
  return decision.options.find((o) => o.key === Number(key)) || null;
}

export function decisionEV(decision, key) {
  const opt = optionByKey(decision, key);
  return opt ? opt.ev : 0;
}

export function decisionLines(decision) {
  return decision.options.map((o) => `${o.key} ${o.label} · ${o.price}`);
}
