// Campaign state, the 9-sortie board, sortie results and the final stats used by the debrief.
import { SORTIES, sortieById, totalStages, totalRescued } from './sorties.js';
import { TUNING } from './config.js';
import { createFeatLedger, earnFeat, seeStormEye, totalFeats } from './featLedger.js';
import { createFlightState, routeTotalFor } from './flightModel.js';
import { createGoalState } from './missionGoals.js';
import { addBanked, sumParts, debriefScoreParts } from './scoreLedger.js';
import { REFIT_CATALOG } from './refitCatalog.js';

export function createCampaign(seed = 9) {
  return {
    seed,
    sortieIndex: 0,
    sortieId: 1,
    landfallSec: TUNING.startLandfallSec,
    rescued: 0,
    score: 0,
    best: 0,
    newBest: false,
    board: SORTIES.map((s) => ({
      id: s.id,
      name: s.name,
      short: s.short,
      grade: null,
      status: s.id === 1 ? 'next' : 'locked',
      score: 0,
      landing: null,
      incident: null,
    })),
    grades: [],
    airframe: 100,
    hull: 100,
    floatL: 100,
    floatR: 100,
    engineL: 100,
    engineR: 100,
    fuelKg: TUNING.initialFuelKg,
    tankKg: TUNING.fullTankKg,
    fuelPctOverride: null,
    refitsUsed: 0,
    upgrades: {},
    feats: createFeatLedger(),
    decisions: [],
    traces: [],
    incidents: [],
    refitLog: [],
    turnaroundLog: [],
    totalFlightSec: 0,
    totalCleanTurns: 0,
    totalSloppyTurns: 0,
    totalRingsThreaded: 0,
    totalRingAttempts: 0,
    totalFuelUsed: 0,
    totalDamage: 0,
    totalLadderBest: 0,
    rings70: null,
    fuelLeftKg: null,
    scoreParts: { banked: 0 },
    completed: false,
    failed: null,
    lastSortieResult: null,
    frontsOutrun: [],
    afterTouchdownSec: 0,
    debriefParts: null,
  };
}

export function currentSortie(campaign) {
  return sortieById(campaign.sortieId);
}

export function startSortie(campaign) {
  const sortie = currentSortie(campaign);
  const state = createFlightState(sortie, {
    fuelKg: campaign.fuelKg,
    tankKg: campaign.tankKg,
    airframe: campaign.airframe,
    hull: campaign.hull,
    floatL: campaign.floatL,
    floatR: campaign.floatR,
    engineL: campaign.engineL,
    engineR: campaign.engineR,
    upgrades: campaign.upgrades,
  });
  state.goals = createGoalState(sortie);
  state.scoreParts = { banked: campaign.scoreParts?.banked || 0, rings: 0 };
  state.campaignSeed = campaign.seed;
  state.landfallSec = campaign.landfallSec;
  state.rescued = campaign.rescued;
  state.staged = false;
  return state;
}

export function evaluateFeats(campaign, state, result) {
  const earned = [];
  const add = (id) => {
    if (earnFeat(campaign.feats, id)) earned.push(id);
  };
  const sortie = sortieById(state.sortieId);
  const landed = result && !result.crash;
  if (state.sortieId === 1 && landed) add('first_light');
  if ((campaign.totalRingsThreaded || 0) >= 4) add('thread_needle');
  if ((campaign.totalCleanTurns || 0) >= 10) add('clean_turner');
  if ((state.ladder?.bestTier || 0) >= 3 || (state.ladder?.mult || 1) >= 8) add('on_rails');
  if (result && result.grade === 'GREASER') add('greaser');
  if ((campaign.feats.stormEyes || 0) >= 3) add('storm_eyes');
  if ((campaign.rescued || 0) >= totalRescued()) add('everyone_home');
  if ((state.decisionLog || []).some((d) => d.id === 'bingo' && d.key === 2)) add('bingo');
  if ((state.goArounds || 0) > 0) add('go_around');
  if (landed && result.grade === 'HARD') add('hard_lesson');
  if (landed && sortie.gust >= 30) add('gust_buster');
  if (landed && state.sortieId >= 7) add('night_light');
  if (landed && result && result.floatSymmetry < 80) add('float_saver');
  if (landed && result && result.speedKt < 60) add('feather');
  if ((state.ringThreaded || 0) >= 10) add('lane_keeper');
  if (landed && result && result.damage && result.damage.total === 0) add('no_sweat');
  if (landed && sortie.front === 'SQUALL LINE') add('squall_runner');
  if (landed && state.sortieId === 7) add('lighthouse');
  if (landed && state.sortieId === 4) add('medevac');
  if (landed && state.sortieId === 9) add('last_light');
  return earned;
}

export function recordSortie(campaign, state, result = {}) {
  const sortie = sortieById(state.sortieId);
  const row = campaign.board.find((b) => b.id === sortie.id);
  const landing = result.landing || state.landingResult || null;
  const grade = result.grade || landing?.grade || 'FIRM';
  const letter = result.letter || landing?.letter || 'A';
  const incident = result.incident || state.incident || null;
  const crash = Boolean(result.crash || state.crashed);
  const landingScore = result.landingScore ?? landing?.score ?? 0;

  if (row) {
    row.grade = crash ? 'F' : letter;
    row.status = 'done';
    row.score = Math.round(landingScore + (state.scoreParts?.rings || 0));
    row.landing = landing;
    row.incident = incident;
  }
  if (!campaign.grades.includes(letter) && !crash) campaign.grades.push(letter);

  if (!crash) {
    campaign.rescued = Math.min(totalRescued(), (campaign.rescued || 0) + (sortie.rescued || 1));
    campaign.frontsOutrun = Array.from(new Set([...(campaign.frontsOutrun || []), sortie.front]));
  }

  // Bank ring points plus clean/ladder/landing/fuel/storm bonuses.
  const ladder = state.ladder || { streak: 0, mult: 1 };
  const ladderBank = Math.round((ladder.streak || 0) * (ladder.mult || 1) * 250);
  const cleanBank = Math.round((state.cleanTurns || 0) * 1000);
  const fuelBank = Math.round((state.fuelKg || 0) * 100);
  const stormBank = state.stormEyeSeen ? 1500 : 0;
  const ringBank = state.scoreParts?.rings || 0;
  const bonus = crash ? 0 : ringBank + cleanBank + ladderBank + fuelBank + stormBank + landingScore;
  addBanked(campaign, bonus);

  // Carry airframe and systems forward.
  campaign.hull = state.hull ?? campaign.hull;
  campaign.floatL = state.floatL ?? campaign.floatL;
  campaign.floatR = state.floatR ?? campaign.floatR;
  campaign.engineL = state.engineL ?? campaign.engineL;
  campaign.engineR = state.engineR ?? campaign.engineR;
  campaign.airframe = state.airframe ?? campaign.airframe;
  campaign.fuelKg = Math.round(state.fuelKg ?? campaign.fuelKg);
  campaign.fuelPctOverride = null;

  campaign.totalFlightSec = (campaign.totalFlightSec || 0) + (state.timeSec || 0);
  campaign.totalCleanTurns = (campaign.totalCleanTurns || 0) + (state.cleanTurns || 0);
  campaign.totalSloppyTurns = (campaign.totalSloppyTurns || 0) + (state.sloppyTurns || 0);
  campaign.totalRingsThreaded = (campaign.totalRingsThreaded || 0) + (state.ringThreaded || 0);
  campaign.totalRingAttempts = (campaign.totalRingAttempts || 0) + (state.rings?.length || 0);
  campaign.totalFuelUsed = (campaign.totalFuelUsed || 0) + (state.fuelUsed || 0);
  campaign.totalDamage = (campaign.totalDamage || 0) + (state.totalDamage || 0);
  campaign.totalLadderBest = Math.max(campaign.totalLadderBest || 0, ladder.mult || 1);
  campaign.decisions.push(...(state.decisionLog || []));
  if (state.recorder && state.recorder.length() > 0) campaign.traces.push({ sortieId: sortie.id, trace: state.recorder.trace() });
  if (incident && (incident.type === 'HARD' || incident.type === 'BOUNCE' || incident.type === 'PORPOISE' || (incident.damage && incident.damage.total > 0))) {
    campaign.incidents.push({ sortieId: sortie.id, ...incident });
  }

  // Feats after totals are updated.
  const beforeFeats = campaign.feats.earned.length;
  const earned = evaluateFeats(campaign, state, { ...result, landing, grade, letter, crash, damage: landing?.damage || result.damage });
  const featsEarned = campaign.feats.earned.length - beforeFeats;
  state.featsEarnedThisSortie = featsEarned;

  campaign.lastSortieResult = {
    sortieId: sortie.id,
    grade: crash ? 'CRASH' : grade,
    letter: crash ? 'F' : letter,
    landing,
    incident,
    crash,
    landingScore,
    ringThreaded: state.ringThreaded || 0,
    ringAttempts: state.rings?.length || 0,
    cleanTurns: state.cleanTurns || 0,
    ladderMult: ladder.mult || 1,
    fuelUsed: state.fuelUsed || 0,
    damage: state.totalDamage || 0,
    flightSec: state.timeSec || 0,
    decisions: state.decisionLog || [],
    featsEarned: earned,
    trace: state.recorder ? state.recorder.trace() : [],
  };
  campaign.score = campaign.scoreParts.banked + (campaign.scoreParts.rings || 0);
  return campaign.lastSortieResult;
}

export function advanceSortie(campaign) {
  const sortie = currentSortie(campaign);
  if (sortie.id >= SORTIES.length) {
    campaign.completed = true;
    return false;
  }
  campaign.sortieIndex = Math.min(SORTIES.length - 1, campaign.sortieIndex + 1);
  campaign.sortieId = SORTIES[campaign.sortieIndex].id;
  for (const row of campaign.board) {
    if (row.status === 'next') row.status = row.grade ? 'done' : 'locked';
  }
  const next = campaign.board.find((b) => b.id === campaign.sortieId);
  if (next) next.status = 'next';
  return true;
}

export function failCampaign(campaign, reason) {
  campaign.failed = reason;
  return campaign;
}

export function boardRows(campaign) {
  return campaign.board.map((row) => {
    const sortie = sortieById(row.id);
    return {
      ...row,
      front: sortie.front,
      lane: sortie.lane,
      isNext: row.id === campaign.sortieId && !campaign.completed,
      isCurrent: row.id === campaign.sortieId,
    };
  });
}

export function nextSortie(campaign) {
  const idx = SORTIES.findIndex((s) => s.id === campaign.sortieId);
  return idx >= 0 && idx + 1 < SORTIES.length ? SORTIES[idx + 1] : null;
}

export function campaignTotals(campaign) {
  return {
    sorties: SORTIES.length,
    stages: totalStages(),
    rescued: campaign.rescued || 0,
    rescuedTotal: totalRescued(),
    ringsPct: campaign.rings70 ?? Math.round((100 * (campaign.totalRingsThreaded || 0)) / Math.max(1, campaign.totalRingAttempts || 1)),
    ladder: campaign.totalLadderBest || 1,
    clean: campaign.totalCleanTurns || 0,
    fuel: campaign.fuelLeftKg ?? Math.round(campaign.fuelKg || 0),
    damage: campaign.totalDamage || 0,
    timeSec: campaign.totalFlightSec || 0,
    refitsUsed: campaign.refitsUsed || 0,
    refitsTotal: REFIT_CATALOG.length,
    feats: campaign.feats.earned.length,
    featsTotal: totalFeats(),
    stormEyes: campaign.feats.stormEyes || 0,
  };
}

export function finalDebrief(campaign) {
  const totals = campaignTotals(campaign);
  return {
    totals,
    parts: campaign.debriefParts || debriefScoreParts(),
    score: sumParts(campaign.debriefParts || debriefScoreParts()),
    best: campaign.best,
    newBest: campaign.newBest,
    landfallSec: campaign.landfallSec,
    frontsOutrun: campaign.frontsOutrun || [],
    feats: campaign.feats,
    incidents: campaign.incidents || [],
    lastResult: campaign.lastSortieResult,
    trace: campaign.traces?.[campaign.traces.length - 1]?.trace || [],
  };
}

export function formatDuration(sec) {
  const s = Math.max(0, Math.floor(sec));
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}`;
}

export function sortieCount() {
  return SORTIES.length;
}
