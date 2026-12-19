// Score ledger. Live score = banked sorties + ring points. Debrief bars sum to the final score.
export const SCORE_LABELS = {
  rescues: 'RESCUES',
  rings: 'RINGS',
  clean: 'CLEAN',
  ladder: 'LADDER',
  landing: 'LANDING',
  feats: 'FEATS',
  fuel: 'FUEL',
  storm: 'STORM',
  speed: 'SPEED',
  banked: 'BANKED',
};

export function sumParts(parts = {}) {
  return Object.values(parts).reduce((sum, v) => sum + (Number(v) || 0), 0);
}

export function liveScore(state) {
  return sumParts(state.scoreParts || {});
}

export function formatScore(n) {
  return String(Math.max(0, Math.round(n))).padStart(6, '0');
}

export function coverScoreParts() {
  // 10 rings threaded (10 x 6000 = 60000) + 151450 banked from sorties 1-8 = 211450.
  return { banked: 151450, rings: 60000 };
}

export function shot1ScoreParts() {
  return { banked: 44050, rings: 24000 };
}

export function debriefScoreParts() {
  return {
    rescues: 81000,
    rings: 42000,
    clean: 35000,
    ladder: 16000,
    landing: 40000,
    feats: 17500,
    fuel: 1100,
    storm: 4500,
    speed: 13204,
  };
}

export function debriefBars(parts = debriefScoreParts()) {
  const order = ['rescues', 'rings', 'clean', 'ladder', 'landing', 'feats', 'fuel', 'storm', 'speed'];
  return order
    .filter((k) => parts[k] !== undefined)
    .map((k) => ({ key: k, label: SCORE_LABELS[k] || k.toUpperCase(), value: parts[k] }));
}

export function bankSortieParts(state, landingScore = 0) {
  const parts = state.scoreParts || {};
  const ladder = state.ladder || { streak: 0, mult: 1 };
  const featsEarned = state.featsEarnedThisSortie || 0;
  return {
    rings: parts.rings || 0,
    rescue: 9000,
    clean: (state.cleanTurns || 0) * 1000,
    ladder: ladder.streak * ladder.mult * 250,
    landing: landingScore || 0,
    feats: featsEarned * 2500,
    fuel: Math.round((state.fuelKg || 0) * 100),
    storm: (state.stormEyeSeen ? 1500 : 0),
  };
}

export function addBanked(campaign, amount) {
  campaign.scoreParts = campaign.scoreParts || { banked: 0 };
  campaign.scoreParts.banked = (campaign.scoreParts.banked || 0) + Math.round(amount);
  campaign.score = sumParts(campaign.scoreParts);
  return campaign.score;
}

export function debriefTotal(parts) {
  return sumParts(parts);
}
