// Turnaround economy: pick 1 of 3. Every pick costs storm minutes from the landfall clock.
import { TUNING } from './config.js';
import { REFIT_CATALOG, applyRefit } from './refitCatalog.js';
import { fuelPct, rangeNm } from './fuelPlanner.js';
import { mechanicLine } from './mechanicCrew.js';

export const TURNAROUND_OPTIONS = [
  { id: 'refuel', key: 1, title: 'REFUEL', costMin: 9, accent: '#f0a63a' },
  { id: 'repair', key: 2, title: 'REPAIR', costMin: 11, accent: '#f0654b' },
  { id: 'refit', key: 3, title: 'REFIT', costMin: 5, accent: '#31c0b8' },
];

export function turnaroundOptions() {
  return TURNAROUND_OPTIONS;
}

export function optionById(id) {
  return TURNAROUND_OPTIONS.find((o) => o.id === id) || TURNAROUND_OPTIONS[0];
}

export function nextRefit(campaign) {
  return REFIT_CATALOG[(campaign.refitsUsed || 0) % REFIT_CATALOG.length];
}

export function previewTurnaround(campaign, id) {
  const opt = optionById(id);
  const tank = campaign.tankKg || TUNING.fullTankKg;
  const costSec = opt.costMin * 60;
  if (id === 'refuel') {
    const fromPct = fuelPct(campaign.fuelKg, tank);
    const addKg = Math.max(0, Math.round(tank * 0.95 - campaign.fuelKg));
    const climb = -Math.round(addKg * 0.303);
    return {
      ...opt,
      costSec,
      lines: [`TANKS ${fromPct}→95%`, `+${addKg}KG`, `CLIMB ${climb} FPM`, `-${opt.costMin} MIN`],
      hover: `+${addKg} kg fuel · climb ${climb} fpm · landfall -${opt.costMin} min`,
      savePct: 0,
      fuelAfter: Math.round(tank * 0.95),
      rangeAfter: Number(rangeNm(tank * 0.95).toFixed(1)),
    };
  }
  if (id === 'repair') {
    const floatNow = Math.round(Math.min(campaign.floatL ?? 100, campaign.floatR ?? 100));
    const floatAvg = Math.round(((campaign.floatL ?? 100) + (campaign.floatR ?? 100)) / 2);
    const floatFrom = floatNow || floatAvg;
    const floatTo = Math.max(floatFrom, 87);
    return {
      ...opt,
      costSec,
      lines: [`FLOAT ${floatFrom}→${floatTo}%`, 'HULL PATCH +8%', `-${opt.costMin} MIN`],
      hover: `Floats ${floatFrom}% → ${floatTo}% · hull +8% · landfall -${opt.costMin} min`,
      savePct: 0,
      floatAfter: floatTo,
    };
  }
  const item = nextRefit(campaign);
  const savePct = Math.round(((9 - opt.costMin) / 9) * 100);
  return {
    ...opt,
    costSec,
    lines: [item.name, item.desc.toUpperCase(), `-${opt.costMin} MIN`, `SAVE ${savePct}%`],
    hover: `${item.name}: ${item.desc} · landfall -${opt.costMin} min · saves ${savePct}% vs refuel`,
    savePct,
    refit: item,
  };
}

export function applyTurnaround(campaign, id) {
  const preview = previewTurnaround(campaign, id);
  const tank = campaign.tankKg || TUNING.fullTankKg;
  if (id === 'refuel') {
    campaign.fuelKg = Math.round(tank * 0.95);
    campaign.fuelPctOverride = null;
  } else if (id === 'repair') {
    campaign.floatL = Math.max(campaign.floatL ?? 0, 87);
    campaign.floatR = Math.max(campaign.floatR ?? 0, 87);
    campaign.hull = Math.min(100, (campaign.hull ?? 100) + 8);
    campaign.airframe = Math.round(((campaign.hull ?? 100) + campaign.floatL + campaign.floatR + (campaign.engineL ?? 100) + (campaign.engineR ?? 100)) / 5);
  } else if (id === 'refit') {
    const item = applyRefit(campaign, campaign.refitsUsed || 0);
    preview.appliedRefit = item;
  }
  campaign.landfallSec = Math.max(0, (campaign.landfallSec || 0) - preview.costSec);
  campaign.turnaroundLog = campaign.turnaroundLog || [];
  campaign.turnaroundLog.push({ id, costMin: preview.costMin, costSec: preview.costSec, sortieId: campaign.sortieId, line: mechanicLine(id) });
  if (campaign.landfallSec <= 0) {
    campaign.failed = 'WALL';
  }
  return { preview, campaign };
}

export function savePctFor(id) {
  const opt = optionById(id);
  return Math.round(((9 - opt.costMin) / 9) * 100);
}

export function turnaroundSummary(campaign) {
  return {
    airframe: campaign.airframe ?? 87,
    fuelPct: campaign.fuelPctOverride ?? fuelPct(campaign.fuelKg, campaign.tankKg || TUNING.fullTankKg),
    fuelKg: Math.round(campaign.fuelKg),
    refitsUsed: campaign.refitsUsed || 0,
    refitsTotal: REFIT_CATALOG.length,
    savePct: savePctFor('refit'),
  };
}
