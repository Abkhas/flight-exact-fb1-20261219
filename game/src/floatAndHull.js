// Float and hull integrity. Asymmetric floats make a touchdown porpoise; a very weak float digs in.
export function floatAverage(state) {
  return ((state.floatL ?? 100) + (state.floatR ?? 100)) / 2;
}

export function floatSymmetry(state) {
  return Math.max(0, Math.min(100, 100 - Math.abs((state.floatL ?? 100) - (state.floatR ?? 100))));
}

export function floatStatus(state) {
  const avg = floatAverage(state);
  const sym = floatSymmetry(state);
  let label = 'EVEN';
  if (sym < 62) label = 'ASYMMETRIC';
  if (avg < 35) label = 'DIG RISK';
  return { avg: Math.round(avg), symmetry: Math.round(sym), label, left: Math.round(state.floatL ?? 100), right: Math.round(state.floatR ?? 100) };
}

export function damageFloat(state, side, amount) {
  if (side === 'L' || side === 'both') state.floatL = Math.max(0, (state.floatL ?? 100) - amount);
  if (side === 'R' || side === 'both') state.floatR = Math.max(0, (state.floatR ?? 100) - amount);
  return floatStatus(state);
}

export function repairFloats(state, target = 87) {
  state.floatL = Math.max(state.floatL ?? 0, target);
  state.floatR = Math.max(state.floatR ?? 0, target);
  return floatStatus(state);
}

export function hullIntegrity(state) {
  return Math.max(0, Math.min(100, Math.round(state.hull ?? 100)));
}
