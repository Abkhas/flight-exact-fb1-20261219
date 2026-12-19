// 20 feats. Earned feats are stored as ids; the debrief draws 20 icons from this array.
export const FEATS = [
  { id: 'first_light', name: 'FIRST LIGHT', icon: '☀', desc: 'Complete sortie 1' },
  { id: 'thread_needle', name: 'THREAD THE NEEDLE', icon: '◎', desc: 'Thread 4 rings' },
  { id: 'clean_turner', name: 'CLEAN TURNER', icon: '↻', desc: '10 clean turns' },
  { id: 'on_rails', name: 'ON RAILS', icon: '≡', desc: 'Reach x8 ladder' },
  { id: 'greaser', name: 'GREASER', icon: '⌁', desc: 'Land under 180 fpm' },
  { id: 'storm_eyes', name: 'STORM EYES', icon: '◉', desc: 'See 3 storm eyes' },
  { id: 'everyone_home', name: 'EVERYONE HOME', icon: '⌂', desc: 'Rescue all 9' },
  { id: 'bingo', name: 'BINGO', icon: '⛽', desc: 'Press on at bingo fuel' },
  { id: 'go_around', name: 'GO AROUND', icon: '↺', desc: 'Go around once' },
  { id: 'hard_lesson', name: 'HARD LESSON', icon: '!', desc: 'Survive a hard landing' },
  { id: 'gust_buster', name: 'GUST BUSTER', icon: '≋', desc: 'Land in a 30kt gust' },
  { id: 'night_light', name: 'NIGHT LIGHT', icon: '☾', desc: 'Land after dusk' },
  { id: 'float_saver', name: 'FLOAT SAVER', icon: '⛵', desc: 'Land asymmetric' },
  { id: 'feather', name: 'FEATHER', icon: '⌄', desc: 'Land under 60kt' },
  { id: 'lane_keeper', name: 'LANE KEEPER', icon: '⋮', desc: 'Hit 10 rings in one sortie' },
  { id: 'no_sweat', name: 'NO SWEAT', icon: '✓', desc: 'Land with zero damage' },
  { id: 'bell_runner', name: 'NINTH BELL RUNNER', icon: '⚡', desc: 'Pass the ninth bell front' },
  { id: 'lighthouse', name: 'LIGHTHOUSE', icon: '♜', desc: 'Complete Lighthouse Keeper' },
  { id: 'medevac', name: 'MEDEVAC', icon: '✚', desc: 'Complete Medevac at Cua Van' },
  { id: 'last_light', name: 'LAST LIGHT', icon: '★', desc: 'Complete sortie 9' },
];

export function totalFeats() {
  return FEATS.length;
}

export function createFeatLedger() {
  return { earned: [], stormEyes: 0, stormEyeIds: [] };
}

export function earnFeat(ledger, id) {
  if (!FEATS.some((f) => f.id === id)) return false;
  if (ledger.earned.includes(id)) return false;
  ledger.earned.push(id);
  return true;
}

export function hasFeat(ledger, id) {
  return ledger.earned.includes(id);
}

export function featProgress(ledger) {
  return { earned: ledger.earned.length, total: FEATS.length };
}

export function seeStormEye(ledger, eyeId) {
  if (!ledger.stormEyeIds.includes(eyeId)) {
    ledger.stormEyeIds.push(eyeId);
    ledger.stormEyes = Math.min(6, ledger.stormEyeIds.length);
    if (ledger.stormEyes >= 3) earnFeat(ledger, 'storm_eyes');
    return true;
  }
  return false;
}
