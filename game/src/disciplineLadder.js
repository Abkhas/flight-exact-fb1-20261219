// Discipline ladder: STEADY x1, SMOOTH x2, IN THE GROOVE x4, ON RAILS x8.
// Clean turns and on-speed holds extend it. Sloppy turns break it back to STEADY.
export const LADDER_TIERS = [
  { name: 'STEADY', mult: 1, min: 0 },
  { name: 'SMOOTH', mult: 2, min: 3 },
  { name: 'IN THE GROOVE', mult: 4, min: 6 },
  { name: 'ON RAILS', mult: 8, min: 10 },
];

export function createLadder() {
  return { streak: 0, tierIndex: 0, name: 'STEADY', mult: 1, best: 0, bestTier: 0, flash: 0, broke: 0 };
}

export function tierForStreak(streak) {
  let idx = 0;
  for (let i = 0; i < LADDER_TIERS.length; i += 1) {
    if (streak >= LADDER_TIERS[i].min) idx = i;
  }
  return idx;
}

export function extendLadder(state, amount = 1) {
  const ladder = state.ladder || (state.ladder = createLadder());
  const before = ladder.tierIndex;
  ladder.streak += amount;
  ladder.tierIndex = tierForStreak(ladder.streak);
  const tier = LADDER_TIERS[ladder.tierIndex];
  ladder.name = tier.name;
  ladder.mult = tier.mult;
  ladder.best = Math.max(ladder.best, ladder.streak);
  ladder.bestTier = Math.max(ladder.bestTier, ladder.tierIndex);
  ladder.flash = 1;
  return { tierUp: ladder.tierIndex > before, tier, ladder };
}

export function breakLadder(state) {
  const ladder = state.ladder || (state.ladder = createLadder());
  const had = ladder.streak > 0;
  ladder.streak = 0;
  ladder.tierIndex = 0;
  ladder.name = LADDER_TIERS[0].name;
  ladder.mult = LADDER_TIERS[0].mult;
  ladder.broke = 1;
  return had;
}

export function ladderView(state) {
  const ladder = state.ladder || createLadder();
  const tier = LADDER_TIERS[ladder.tierIndex];
  const next = LADDER_TIERS[Math.min(LADDER_TIERS.length - 1, ladder.tierIndex + 1)];
  return {
    name: ladder.name,
    mult: ladder.mult,
    streak: ladder.streak,
    best: ladder.best,
    tierIndex: ladder.tierIndex,
    nextName: next.name,
    nextAt: next.min,
    tiers: LADDER_TIERS,
    lit: ladder.tierIndex,
  };
}

export function ladderBonus(state) {
  const ladder = state.ladder || createLadder();
  return ladder.streak * ladder.mult * 250;
}
