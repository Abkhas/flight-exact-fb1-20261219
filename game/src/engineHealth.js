// Engine health and temperature. A hot engine loses power and can force a mayday.
export function updateEngineHealth(state, dt) {
  const temp = state.engineTemp ?? 62;
  if (temp > 112) {
    const heat = (temp - 112) * 0.08 * dt;
    state.engineR = Math.max(0, (state.engineR ?? 100) - heat);
    state.engineL = Math.max(0, (state.engineL ?? 100) - heat * 0.55);
  }
  state.engineHot = temp > 108;
  return state.engineHot;
}

export function engineStatus(state) {
  const temp = state.engineTemp ?? 62;
  const health = Math.round(state.engineR ?? 100);
  let label = 'NORMAL';
  if (temp > 118) label = 'HOT ENG';
  else if (temp > 108) label = 'WARM';
  else if (health < 45) label = 'ROUGH';
  return { temp: Math.round(temp), health, label, hot: temp > 108, cool: Math.max(0, Math.min(100, Math.round(120 - temp))) };
}

export function enginePowerFactor(state) {
  const health = Math.max(20, (state.engineR ?? 100) * 0.65 + (state.engineL ?? 100) * 0.35);
  return 0.55 + (health / 100) * 0.45;
}

export function repairEngines(state, target = 78) {
  state.engineR = Math.max(state.engineR ?? 0, target);
  state.engineL = Math.max(state.engineL ?? 0, target);
  state.engineTemp = Math.min(state.engineTemp ?? 62, 82);
  return engineStatus(state);
}
