// Priced decisions. Every option carries an explicit price and an expected-value note.
// Blind pressing is negative-EV: STRAIGHT IN drops two rings (-12000) but saves 30 s of storm clock;
// PRESS ON keeps the rings and leaves 99 kg spare, but spends no clock. GO AROUND costs 25 kg + 90 s.
import { TUNING } from './config.js';

export const BINGO_FUEL = {
  id: 'bingo',
  title: 'BINGO FUEL',
  prompt: 'FUEL LOW — STRAIGHT IN OR PRESS ON?',
  options: [
    {
      key: 1,
      label: 'STRAIGHT IN',
      price: 'DROPS 2 RINGS',
      detail: 'Cuts the corner. Next 2 rings drop. +30s landfall.',
      effects: { dropRings: 2, landfallBonusSec: 30, spareKg: 0 },
      ev: -12000,
    },
    {
      key: 2,
      label: 'PRESS ON',
      price: '99KG SPARE',
      detail: 'Keeps every ring. Reserve tops to 99 kg spare. No clock saved.',
      effects: { dropRings: 0, landfallBonusSec: 0, spareKg: TUNING.bingoSpareKg },
      ev: 0,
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
