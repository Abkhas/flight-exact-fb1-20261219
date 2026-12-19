// Staged screenshot scenes. Every number shown in shots 0-3 is set here and drawn by the real HUD,
// world renderers and recorder graph. No pixels are pre-baked.
import { SORTIES, sortieById, totalStages, totalRings } from './sorties.js';
import { createFlightState } from './flightModel.js';
import { createCampaign } from './sortieBoard.js';
import { createGoalState as makeGoals } from './missionGoals.js';
import { coverScoreParts, shot1ScoreParts, debriefScoreParts, sumParts } from './scoreLedger.js';
import { recordTrace, traceLengthMatches } from './touchdownRecorder.js';
import { createFeatLedger, FEATS } from './featLedger.js';
import { REFIT_CATALOG } from './refitCatalog.js';
import { createSeaState } from './seaState.js';
import { coverCountsLine, coverPanelCoverage, coverFork } from './coverShot.js';

function makeGoalsFrom(list) {
  return list.map((g) => ({ ...g, progress: g.done ? g.target : 0, done: Boolean(g.done) }));
}

export function buildDebriefTrace() {
  const duration = 72;
  const trace = recordTrace(duration, (t) => {
    const f = t / duration;
    const altitude = Math.max(0, 520 * (1 - f) ** 1.25 + Math.sin(t * 0.5) * 3 * (1 - f));
    const speed = 96 - 44 * f + Math.sin(t * 0.35) * 3 * (1 - f * 0.5);
    const sink = 110 + 66 * f + 120 * Math.exp(-(((t - 40) / 4.2) ** 2));
    const bank = 8 * Math.sin(t * 0.22) + 3 * Math.sin(t * 0.5);
    const gust = 18 + 8 * Math.sin(t * 0.4) + 4 * Math.sin(t * 0.9);
    let event = '';
    if (Math.abs(t - 10) < 0.01) event = 'RING 9';
    else if (Math.abs(t - 22) < 0.01) event = 'CLEAN';
    else if (Math.abs(t - 34) < 0.01) event = 'GUST';
    else if (Math.abs(t - 44) < 0.01) event = 'DOWNDRAUGHT';
    else if (Math.abs(t - 58) < 0.01) event = 'FLARE';
    else if (Math.abs(t - 68) < 0.01) event = 'RING 12';
    else if (Math.abs(t - 72) < 0.01) event = 'TOUCHDOWN';
    return {
      altitude: t >= 72 ? 0 : altitude,
      speed: t >= 72 ? 52 : speed,
      sink: t >= 72 ? 176 : sink,
      bank,
      gust,
      event,
    };
  }, 10);
  return trace;
}

export function stageCover(seed = 9) {
  const sortie = sortieById(9);
  const state = createFlightState(sortie, {
    speed: 93,
    altitude: 311,
    heading: 277,
    throttle: 30,
    fuelKg: 44,
    tankKg: 367,
    airframe: 89,
    hull: 89,
    floatL: 38,
    floatR: 92,
    engineL: 92,
    engineR: 74,
    upgrades: {},
  });
  state.staged = true;
  state.t = 14.2;
  state.timeSec = 68.4;
  state.routeNm = 2.3;
  state.routeTotalNm = 3.0;
  state.rings.forEach((r, i) => { r.state = i < 10 ? 'threaded' : 'pending'; });
  state.ringIndex = 10;
  state.ringThreaded = 10;
  state.ringMissed = 0;
  state.scoreParts = coverScoreParts();
  state.fuelPctOverride = 12;
  state.coolOverride = 74;
  state.engineROverride = 74;
  state.gearDown = true;
  state.flapsDown = true;
  state.flareTimer = 5;
  state.flareLit = true;
  state.bank = -14;
  state.pitch = 2;
  state.sinkFpm = 176;
  state.xwind = 12;
  state.headwind = 15;
  state.gust = 32;
  state.downdraught = 0;
  state.stall = false;
  state.engineHot = false;
  state.engineTemp = 46;
  state.cleanTurns = 25;
  state.ladder = { streak: 10, tierIndex: 3, name: 'ON RAILS', mult: 8, best: 10, bestTier: 3, flash: 1, broke: 0 };
  state.turn = { active: false, dir: 0, cleanTime: 0, sloppy: false, bankSum: 0, samples: 0, peakBank: 0, lastCleanBank: 25 };
  state.goals = makeGoalsFrom([
    { id: 'rings4', label: 'THREAD 4 RINGS', type: 'rings', target: 4, done: true },
    { id: 'clean2', label: 'CLEAN TURN x2', type: 'cleanTurn', target: 2, done: true },
    { id: 'speed12', label: 'HOLD ON-SPEED 12S', type: 'speedHold', target: 12, done: false },
    { id: 'rings8', label: 'THREAD 8 RINGS', type: 'rings', target: 8, done: true },
    { id: 'eye', label: 'STORM EYE', type: 'stormEye', target: 1, done: false },
    { id: 'land', label: 'WATER LANDING', type: 'landing', target: 1, done: false },
  ]);
  state.overrides = {
    landfallSec: 287,
    rescued: 9,
    score: 211450,
    best: 211450,
    viewLabel: 'CHASE VIEW',
    region: 'NARROWS',
    front: { name: 'NINTH BELL', phase: '3/3', gust: 32, wallNm: 2.8 },
    ladder: { name: 'ON RAILS', mult: 8, streak: 10, tierIndex: 3, best: 10, nextName: 'ON RAILS', nextAt: 10, tiers: [], lit: 3 },
    stage: { number: 3, total: 3, name: 'FINAL APPROACH', index: 2 },
    goals: state.goals,
    speed: 93,
    altitude: 311,
    heading: 277,
    sink: 176,
    gate: { min: 72, max: 84 },
    speedStatus: { label: 'ON SPEED', ok: true, color: '#7bd88f', error: 0 },
    ringInfo: { number: 11, total: 12, remainingNm: 0.139, remainingM: 258, gate: { min: 72, max: 84 }, dropped: false },
    ringGate: { min: 72, max: 84 },
    ringRemainingM: 258,
    ringStatus: { label: 'ON SPEED', ok: true, color: '#7bd88f', error: 0 },
    chartNm: 2.3,
    runwayLabel: 'RUNWAY 27 · 0.7NM',
    runwaySub: 'ON GLIDESLOPE · XWIND 12 · HEAD 15',
    stability: { label: 'STABLE', score: 86, stable: true },
    airframe: 89,
    floatL: 38,
    floatR: 92,
    engineR: 74,
    fuelPct: 12,
    fuelKg: 44,
    rangeNm: 8.6,
    decision: {
      id: 'bingo',
      title: 'BINGO FUEL',
      subtitle: '',
      options: [
        { key: 1, label: 'STRAIGHT IN', price: 'BURN 38KG' },
        { key: 2, label: 'PRESS ON', price: 'BURN 43KG' },
      ],
    },
    refitsUsed: 3,
    refitsTotal: 18,
    stormEyes: 3,
    radio: 'Flare path lit. Wind 310/19 gust 32. Keep her steady, Hai Au 07.',
    callout: { name: 'ON RAILS', mult: 8 },
    cleanTurn: 25,
    ringBonus: '+6000 ON SPEED',
    downdraught: 0,
    centerAlert: null,
    checklist: null,
  };
  return { screen: 'flight', state, campaign: null, sortie, ui: {}, seed, cover: true };
}

export function stageCockpit(seed = 9) {
  const sortie = sortieById(4);
  const state = createFlightState(sortie, {
    speed: 74,
    altitude: 141,
    heading: 242,
    throttle: 41,
    fuelKg: 222,
    tankKg: 900,
    airframe: 87,
    hull: 87,
    floatL: 42,
    floatR: 42,
    engineL: 74,
    engineR: 74,
    upgrades: { engine: 6, floats: 5 },
  });
  state.staged = true;
  state.view = 'cockpit';
  state.t = 8.7;
  state.timeSec = 31.2;
  state.routeNm = 1.42;
  state.routeTotalNm = 1.72;
  state.rings.forEach((r, i) => { r.state = i < 3 ? 'threaded' : 'pending'; });
  state.ringIndex = 3;
  state.ringThreaded = 3;
  state.scoreParts = shot1ScoreParts();
  state.fuelPctOverride = 25;
  state.coolOverride = 62;
  state.engineROverride = 74;
  state.gearDown = true;
  state.flapsDown = true;
  state.flareTimer = 4;
  state.flareLit = true;
  state.bank = 3;
  state.pitch = -4;
  state.sinkFpm = 955;
  state.xwind = 12;
  state.headwind = 15;
  state.gust = 17;
  state.downdraught = 276;
  state.stall = false;
  state.engineHot = false;
  state.engineTemp = 58;
  state.cleanTurns = 0;
  state.ladder = { streak: 0, tierIndex: 0, name: 'STEADY', mult: 1, best: 0, bestTier: 0, flash: 0, broke: 0 };
  state.turn = { active: false, dir: 0, cleanTime: 0, sloppy: false, bankSum: 0, samples: 0, peakBank: 0, lastCleanBank: 25 };
  state.goals = makeGoalsFrom([
    { id: 'clean', label: 'CLEAN TURN x2', type: 'cleanTurn', target: 2, done: false },
    { id: 'land', label: 'WATER LANDING', type: 'landing', target: 1, done: false },
  ]);
  state.overrides = {
    landfallSec: 3437,
    rescued: 0,
    score: 68050,
    best: 211450,
    viewLabel: 'COCKPIT VIEW',
    region: 'FINAL APPROACH',
    front: { name: 'OUTER BAND', phase: '2/3', gust: 17, wallNm: 14.2 },
    ladder: { name: 'STEADY', mult: 1, streak: 0, tierIndex: 0, best: 0, nextName: 'SMOOTH', nextAt: 3, tiers: [], lit: 0 },
    stage: { number: 2, total: 2, name: 'FINAL APPROACH', index: 1 },
    goals: state.goals,
    speed: 74,
    altitude: 141,
    heading: 242,
    sink: 955,
    gate: { min: 72, max: 84 },
    speedStatus: { label: 'ON SPEED', ok: true, color: '#7bd88f', error: 0 },
    ringInfo: { number: 4, total: 4, remainingNm: 0.065, remainingM: 120, gate: { min: 72, max: 84 }, dropped: false },
    ringGate: { min: 72, max: 84 },
    ringRemainingM: 120,
    ringStatus: { label: 'ON SPEED', ok: true, color: '#7bd88f', error: 0 },
    chartNm: 0.3,
    runwayLabel: 'FINAL APPROACH · SEA LANE 24 · 0.3NM',
    runwaySub: 'ON GLIDESLOPE · XWIND 12 · HEAD 15',
    stability: { label: 'UNSTABLE', score: 34, stable: false },
    airframe: 87,
    floatL: 42,
    floatR: 42,
    engineR: 74,
    fuelPct: 25,
    fuelKg: 222,
    rangeNm: 43.3,
    decision: {
      id: 'goAround',
      title: 'GO AROUND?',
      subtitle: 'SINKING 955 FPM',
      options: [
        { key: 1, label: 'GO AROUND', price: '25kg · 90s' },
        { key: 2, label: 'CONTINUE', price: 'hard risk' },
      ],
    },
    refitsUsed: 2,
    refitsTotal: 18,
    stormEyes: 1,
    radio: 'Swell 1.8m, period 7s. Wind 310/12 gust 17. Lane 24 lights are with you.',
    callout: null,
    cleanTurn: null,
    ringBonus: null,
    downdraught: 276,
    centerAlert: { title: 'GO AROUND?', sub: 'SINKING 955 FPM · 1 GO AROUND 25KG 90S / 2 CONTINUE HARD RISK' },
    checklist: [
      { label: 'GEAR DOWN', done: true },
      { label: 'FLAPS 30', done: true },
      { label: 'LANE 24', done: true },
      { label: 'FLARES LIT', done: true },
      { label: 'SPEED 72-84', done: true },
    ],
  };
  return { screen: 'flight', state, campaign: null, sortie, ui: {}, seed };
}

export function stageTurnaround(seed = 9) {
  const campaign = createCampaign(seed);
  campaign.sortieIndex = 4;
  campaign.sortieId = 5;
  campaign.landfallSec = 52 * 60;
  campaign.rescued = 4;
  campaign.airframe = 87;
  campaign.hull = 87;
  campaign.floatL = 42;
  campaign.floatR = 42;
  campaign.engineL = 78;
  campaign.engineR = 74;
  campaign.fuelKg = 222;
  campaign.tankKg = 900;
  campaign.fuelPctOverride = 25;
  campaign.refitsUsed = 2;
  campaign.upgrades = { engine: 6, floats: 5 };
  campaign.scoreParts = { banked: 93050 };
  campaign.score = 93050;
  campaign.board = campaign.board.map((row) => {
    if (row.id <= 3) return { ...row, grade: 'S', status: 'done', score: 24000 + row.id * 1000 };
    if (row.id === 4) return { ...row, grade: 'A', status: 'done', score: 68050 };
    if (row.id === 5) return { ...row, grade: null, status: 'next', score: 0 };
    return { ...row, grade: null, status: 'locked', score: 0 };
  });
  campaign.feats.earned = ['first_light', 'thread_needle', 'medevac', 'no_sweat'];
  campaign.feats.stormEyes = 1;
  return { screen: 'turnaround', state: null, campaign, sortie: sortieById(5), ui: { hovered: 'refit', selected: null }, seed };
}

export function stageDebrief(seed = 9) {
  const campaign = createCampaign(seed);
  campaign.completed = true;
  campaign.sortieIndex = 8;
  campaign.sortieId = 9;
  campaign.landfallSec = 224; // 3:44 after touchdown
  campaign.rescued = 9;
  campaign.best = 250304;
  campaign.newBest = true;
  campaign.score = 250304;
  campaign.scoreParts = { banked: 250304 };
  campaign.debriefParts = debriefScoreParts();
  campaign.totalFlightSec = 37 * 60 + 24;
  campaign.totalCleanTurns = 35;
  campaign.totalSloppyTurns = 4;
  campaign.totalRingsThreaded = 29;
  campaign.totalRingAttempts = 42;
  campaign.rings70 = 70;
  campaign.totalLadderBest = 8;
  campaign.fuelLeftKg = 11;
  campaign.totalDamage = 55;
  campaign.refitsUsed = 3;
  campaign.frontsOutrun = ['OUTER BAND', 'GUST FRONT', 'NINTH BELL'];
  campaign.feats = createFeatLedger();
  campaign.feats.earned = ['first_light', 'thread_needle', 'clean_turner', 'on_rails', 'greaser', 'everyone_home', 'last_light'];
  campaign.feats.stormEyes = 3;
  campaign.feats.stormEyeIds = ['eye1', 'eye2', 'eye3'];
  campaign.board = campaign.board.map((row) => ({
    ...row,
    grade: row.id === 4 ? 'A' : 'S',
    status: 'done',
    score: row.id === 9 ? 250304 : 20000 + row.id * 1200,
  }));
  const trace = buildDebriefTrace();
  campaign.traces = [{ sortieId: 9, trace }];
  campaign.incidents = [{
    sortieId: 7,
    type: 'HARD',
    sinkFpm: 640,
    gearBefore: 100,
    gearAfter: 83,
    hullBefore: 100,
    hullAfter: 71,
    floatAfter: 83,
    damage: { gear: 17, hull: 29, total: 46 },
    swellPhase: 'CREST',
    speedKt: 71,
    offsetM: 2.4,
    crabDeg: 6,
    notes: ['HARD SINK'],
    line: 'HARD 640FPM · GEAR 83 · HULL 71',
    radio: 'HANH: Hard landing, 640 feet per minute. Gear 83, hull 71. Get her to the ramp.',
  }];
  campaign.lastSortieResult = {
    sortieId: 9,
    grade: 'GREASER',
    letter: 'S',
    landing: {
      grade: 'GREASER',
      letter: 'S',
      sinkFpm: 176,
      speedKt: 52,
      offsetM: 1.7,
      crabDeg: 3,
      bankDeg: 1,
      floatSymmetry: 98,
      swellPhase: 'TROUGH',
      gearDown: true,
      flapsDown: true,
      damage: { gear: 0, hull: 0, total: 0, energy: 0 },
      score: 40000,
      notes: ['SILK'],
    },
    incident: null,
    crash: false,
    landingScore: 40000,
    ringThreaded: 11,
    ringAttempts: 12,
    cleanTurns: 6,
    ladderMult: 8,
    fuelUsed: 33,
    damage: 0,
    flightSec: 72,
    decisions: [],
    featsEarned: ['last_light'],
    trace,
  };
  return { screen: 'debrief', state: null, campaign, sortie: sortieById(9), ui: {}, seed };
}

export function stageShot(name, seed = 9) {
  switch (name) {
    case 'cover':
    case 'shot0':
    case 'flight':
      return stageCover(seed);
    case 'cockpit':
    case 'shot1':
      return stageCockpit(seed);
    case 'turnaround':
    case 'shot2':
      return stageTurnaround(seed);
    case 'debrief':
    case 'shot3':
      return stageDebrief(seed);
    default:
      return null;
  }
}

export function verifyShotData() {
  const cover = stageCover(9);
  const cockpit = stageCockpit(9);
  const turn = stageTurnaround(9);
  const debrief = stageDebrief(9);
  const trace = debrief.campaign.traces[0].trace;
  return {
    coverScore: sumParts(cover.state.scoreParts),
    cockpitScore: sumParts(cockpit.state.scoreParts),
    debriefScore: sumParts(debrief.campaign.debriefParts),
    traceLength: trace.length,
    traceMatches: traceLengthMatches(trace, 72, 10),
    stages: totalStages(),
    rings: totalRings(),
    sorties: SORTIES.length,
    refits: REFIT_CATALOG.length,
    feats: FEATS.length,
    turnLandfall: turn.campaign.landfallSec,
    coverCounts: coverCountsLine(),
    coverPanelCoverage: coverPanelCoverage(),
    coverFork: coverFork(cover.state),
    sea: createSeaState(SORTIES[3].swell, 24, 0),
  };
}
