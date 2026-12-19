// Gust cells: rolling gusts that shake the boat, push the lane offset and kick the bank.
import { createRandom } from './seededRandom.js';

export function createGustCells(sortie) {
  const random = createRandom((sortie.seed || 1) * 17 + 3);
  const cells = [];
  for (let i = 0; i < 5; i += 1) {
    cells.push({
      at: 0.08 + i * 0.19 + random() * 0.05,
      width: 0.05 + random() * 0.05,
      strength: 0.55 + random() * 0.45,
      period: 1.6 + random() * 1.8,
      phase: random() * Math.PI * 2,
    });
  }
  return cells;
}

export function gustAt(cells, sortie, routeFraction, t) {
  const maxGust = sortie.gust || 20;
  const base = sortie.windKt || 10;
  let extra = 0;
  for (const c of cells) {
    const d = Math.abs(routeFraction - c.at);
    const envelope = Math.max(0, 1 - d / c.width);
    if (envelope > 0) {
      const wave = 0.5 + 0.5 * Math.sin(t * ((Math.PI * 2) / c.period) + c.phase);
      extra = Math.max(extra, envelope * c.strength * wave);
    }
  }
  return Math.min(maxGust, base + (maxGust - base) * extra);
}

export function gustLabel(gust) {
  return `${Math.round(gust)}KT`;
}

export function gustCellsCount() {
  return 5;
}
