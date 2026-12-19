// Stall buffet, overspeed shake and control authority. Authority scales with airspeed.
import { TUNING } from './config.js';

export function controlAuthority(state) {
  const speed = state.speed;
  let authority = Math.max(0.35, Math.min(1.25, speed / 78));
  if (state.stall) authority *= 0.35;
  authority *= 1 + (state.upgrades?.turn || 0) / 100;
  return authority;
}

export function updateStall(state, dt, upgrades = {}) {
  const events = [];
  const speed = state.speed;
  const wasStall = state.stall;
  state.stall = speed < TUNING.stallSpeed;
  const overspeed = speed > TUNING.overspeed;
  state.overspeed = overspeed;

  if (state.stall) {
    state.buffet = Math.min(1, (state.buffet || 0) + dt * 3.2);
    state.sinkFpm += 210 * dt;
    state.speed = Math.max(30, state.speed - 6 * dt);
    if (!wasStall) events.push({ type: 'stall' });
  } else {
    state.buffet = Math.max(0, (state.buffet || 0) - dt * 2.4);
  }

  if (overspeed) {
    state.overspeedShake = Math.min(1, (state.overspeedShake || 0) + dt * 3.0);
    state.airframe = Math.max(0, (state.airframe || 100) - 1.8 * dt);
    if (!state._overWarned) {
      state._overWarned = true;
      events.push({ type: 'overspeed' });
    }
  } else {
    state.overspeedShake = Math.max(0, (state.overspeedShake || 0) - dt * 2.6);
    state._overWarned = false;
  }

  const vibrationFactor = Math.max(0.5, 1 + (upgrades.vibration || 0) / 100);
  state.shake = Math.max(
    (state.buffet || 0) * 1.0,
    (state.overspeedShake || 0) * 0.9,
    Math.abs(state.gust || 0) / 90,
  ) * vibrationFactor;
  return events;
}

export function stallLabel(state) {
  if (state.stall) return 'STALL';
  if (state.overspeed) return 'OVERSPEED';
  if ((state.buffet || 0) > 0.25) return 'BUFFET';
  return 'CLEAN';
}
