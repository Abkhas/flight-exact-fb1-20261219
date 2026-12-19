// Downdraught columns on final approach. They push sink down; the GO AROUND decision prices them.
import { createRandom } from './seededRandom.js';

export function createDowndraughts(sortie) {
  const random = createRandom((sortie.seed || 1) * 31 + 7);
  const columns = [];
  const count = sortie.id >= 4 ? 3 : 2;
  for (let i = 0; i < count; i += 1) {
    columns.push({
      at: 0.55 + i * 0.14 + random() * 0.03,
      width: 0.055 + random() * 0.025,
      strength: 120 + sortie.id * 22 + random() * 60,
      phase: random() * Math.PI * 2,
    });
  }
  return columns;
}

export function downdraughtAt(columns, routeFraction, t) {
  let total = 0;
  for (const c of columns) {
    const d = Math.abs(routeFraction - c.at);
    const envelope = Math.max(0, 1 - d / c.width);
    if (envelope > 0) {
      const pulse = 0.72 + 0.28 * Math.sin(t * 1.4 + c.phase);
      total = Math.max(total, envelope * c.strength * pulse);
    }
  }
  return total;
}

export function downdraughtLabel(fpm) {
  return `${Math.round(fpm)} FPM`;
}
