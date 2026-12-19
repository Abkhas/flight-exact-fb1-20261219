// Throttle lever movement and throttle discipline. Smooth lever work earns a small discipline bonus;
// slamming the lever between idle and full breaks it.
export function updateThrottle(state, axis, dt) {
  const before = state.throttle;
  const rate = 38;
  state.throttle = Math.max(0, Math.min(100, state.throttle + axis * rate * dt));
  const delta = Math.abs(state.throttle - before);
  state.throttleRate = delta / Math.max(0.0001, dt);
  state.throttleJerk = (state.throttleJerk || 0) + Math.max(0, state.throttleRate - 55) * dt;
  return state.throttle;
}

export function throttleDiscipline(state, dt) {
  state.throttleDiscipline = state.throttleDiscipline ?? 100;
  if (state.throttleRate > 80) state.throttleDiscipline = Math.max(0, state.throttleDiscipline - 18 * dt);
  else if (state.throttleRate < 30) state.throttleDiscipline = Math.min(100, state.throttleDiscipline + 4 * dt);
  return state.throttleDiscipline;
}

export function throttleAdvice(state) {
  if (state.throttle > 85) return 'EASE OFF';
  if (state.throttle < 22) return 'ADD POWER';
  return 'SMOOTH';
}

export function throttleLabel(state) {
  return `${Math.round(state.throttle)}%`;
}
