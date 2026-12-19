// 18 refits. Every REFIT pick consumes the next unused refit and applies its effect.
export const REFIT_CATALOG = [
  { id: 1, name: 'STORM PLUGS', icon: '⚡', desc: 'Engine +6%', effect: { engine: 6 } },
  { id: 2, name: 'FLOAT PATCH', icon: '🛟', desc: 'Floats +5%', effect: { floats: 5 } },
  { id: 3, name: 'LEAN MIXTURE', icon: '⛽', desc: 'Burn -8%', effect: { burnPct: -8 } },
  { id: 4, name: 'HULL SEAL', icon: '🛠', desc: 'Hull +5%', effect: { hull: 5 } },
  { id: 5, name: 'TRIM TABS', icon: '↔', desc: 'Turn authority +6%', effect: { turn: 6 } },
  { id: 6, name: 'PITOT WARMER', icon: '🌡', desc: 'Speed gate +2 kt', effect: { gate: 2 } },
  { id: 7, name: 'FLARE RACK', icon: '✦', desc: '+1 flare', effect: { flare: 1 } },
  { id: 8, name: 'PROP BALANCE', icon: '◎', desc: 'Vibration -20%', effect: { vibration: -20 } },
  { id: 9, name: 'DITCHING KIT', icon: '🧰', desc: 'Crash margin +4%', effect: { crashMargin: 4 } },
  { id: 10, name: 'RADIO TUNE', icon: '📻', desc: 'Bingo reserve +8 kg', effect: { reserve: 8 } },
  { id: 11, name: 'RUDDER LINK', icon: '↕', desc: 'Crab -15%', effect: { crab: -15 } },
  { id: 12, name: 'SWELL KEEL', icon: '🌊', desc: 'Swell damage -10%', effect: { swellDamage: -10 } },
  { id: 13, name: 'NIGHT LAMPS', icon: '💡', desc: 'Lane lights +1', effect: { lights: 1 } },
  { id: 14, name: 'CARGO NETS', icon: '📦', desc: 'Supply score +5%', effect: { cargo: 5 } },
  { id: 15, name: 'MED KIT', icon: '✚', desc: 'Medevac score +5%', effect: { medevac: 5 } },
  { id: 16, name: 'LIGHTHOUSE LENS', icon: '🔭', desc: 'Storm eyes +1', effect: { eye: 1 } },
  { id: 17, name: 'RESCUE HOIST', icon: '🪝', desc: 'Rescue +4%', effect: { rescue: 4 } },
  { id: 18, name: 'STORM GAUGE', icon: '🧭', desc: 'Wall clock +15 s', effect: { clock: 15 } },
];

export function applyRefit(state, index) {
  const item = REFIT_CATALOG[index % REFIT_CATALOG.length];
  state.refitsUsed = Math.min(REFIT_CATALOG.length, (state.refitsUsed || 0) + 1);
  state.refitLog = state.refitLog || [];
  state.refitLog.push({ index, name: item.name, effect: item.effect, sortie: state.sortieId });
  state.upgrades = state.upgrades || {};
  for (const [k, v] of Object.entries(item.effect)) {
    state.upgrades[k] = (state.upgrades[k] || 0) + v;
  }
  return item;
}

export function totalRefits() {
  return REFIT_CATALOG.length;
}
