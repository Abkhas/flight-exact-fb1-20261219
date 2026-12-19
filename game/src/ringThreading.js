// Rings along the route. Threading a ring inside the ring speed gate scores +6000 and extends the
// ladder. A ring passed outside the gate is missed; STRAIGHT IN can drop the next two rings.
import { gateForSortie, inGate } from './speedGates.js';

export function createRings(sortie, routeTotalNm) {
  const rings = [];
  const spacing = (routeTotalNm - 0.7) / Math.max(1, sortie.rings);
  for (let i = 0; i < sortie.rings; i += 1) {
    rings.push({
      index: i,
      number: i + 1,
      atNm: Number(((i + 1) * spacing).toFixed(3)),
      state: 'pending',
      dropped: false,
      offsetX: Math.sin(i * 1.7 + sortie.id) * 0.18,
      offsetAlt: 180 + Math.cos(i * 1.3 + sortie.id) * 55,
    });
  }
  return rings;
}

export function ringAhead(state) {
  const rings = state.rings || [];
  for (let i = 0; i < rings.length; i += 1) {
    const r = rings[i];
    if (r.state === 'pending' || r.state === 'dropped') return r;
  }
  return null;
}

export function ringRemainingNm(state) {
  const r = ringAhead(state);
  if (!r) return 0;
  return Math.max(0, r.atNm - state.routeNm);
}

export function updateRings(state, dt) {
  const events = [];
  const rings = state.rings || [];
  const gate = gateForSortie(state.sortieId, state.upgrades).ring;
  for (let i = 0; i < rings.length; i += 1) {
    const r = rings[i];
    if (r.state !== 'pending' && r.state !== 'dropped') continue;
    if (state.routeNm >= r.atNm) {
      if (r.dropped) {
        r.state = 'dropped';
        state.ringIndex = Math.max(state.ringIndex, i + 1);
        events.push({ type: 'ringDropped', ring: r });
        continue;
      }
      const speedOk = inGate(state.speed, gate);
      const altOk = Math.abs(state.altitude - r.offsetAlt) < 260 || state.altitude > 60;
      const bankOk = Math.abs(state.bank) < 30;
      if (speedOk && altOk && bankOk) {
        r.state = 'threaded';
        state.ringThreaded = (state.ringThreaded || 0) + 1;
        state.ringStreak = (state.ringStreak || 0) + 1;
        state.scoreParts.rings = (state.scoreParts.rings || 0) + 6000;
        state.lastRingResult = { ok: true, number: r.number, bonus: 6000, t: state.t };
        events.push({ type: 'ringThreaded', ring: r, bonus: 6000 });
      } else {
        r.state = 'missed';
        state.ringMissed = (state.ringMissed || 0) + 1;
        state.ringStreak = 0;
        state.lastRingResult = { ok: false, number: r.number, reason: !speedOk ? 'SPEED' : !bankOk ? 'BANK' : 'ALT', t: state.t };
        events.push({ type: 'ringMissed', ring: r, reason: state.lastRingResult.reason });
      }
      state.ringIndex = Math.max(state.ringIndex, i + 1);
    }
  }
  return events;
}

export function dropNextRings(state, count = 2) {
  const rings = state.rings || [];
  let dropped = 0;
  for (let i = 0; i < rings.length && dropped < count; i += 1) {
    if (rings[i].state === 'pending') {
      rings[i].dropped = true;
      dropped += 1;
    }
  }
  state.ringsDropped = (state.ringsDropped || 0) + dropped;
  return dropped;
}

export function ringCounts(state) {
  const rings = state.rings || [];
  const threaded = rings.filter((r) => r.state === 'threaded').length;
  const missed = rings.filter((r) => r.state === 'missed').length;
  const dropped = rings.filter((r) => r.state === 'dropped').length;
  const pending = rings.filter((r) => r.state === 'pending' || r.dropped).length;
  return { threaded, missed, dropped, pending, total: rings.length };
}

export function ringAheadInfo(state) {
  const r = ringAhead(state);
  if (!r) return null;
  return {
    number: r.number,
    total: state.rings.length,
    remainingNm: Math.max(0, r.atNm - state.routeNm),
    remainingM: Math.round(Math.max(0, r.atNm - state.routeNm) * 1852),
    gate: gateForSortie(state.sortieId, state.upgrades).ring,
    dropped: r.dropped,
  };
}
