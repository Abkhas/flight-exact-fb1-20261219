// Boot, input and the one fixed-step loop. Modes: hangar, flight, turnaround, debrief, fail,
// campaignFail. ?shot=cover|cockpit|turnaround|debrief stages a screenshot scene.
import { STEP, TUNING } from './config.js';
import { createCampaign, startSortie, recordSortie, advanceSortie, currentSortie, campaignTotals, finalDebrief } from './sortieBoard.js';
import { sortieById, SORTIES } from './sorties.js';
import { stepFlight, toggleGear, toggleFlaps, dropFlare, landingMetrics } from './flightModel.js';
import { createInput } from './inputMap.js';
import { createRenderer } from './render.js';
import { createSound } from './soundEngine.js';
import { stageShot } from './shotDirector.js';
import { createGustCells, gustAt } from './gustCells.js';
import { createDowndraughts, downdraughtAt } from './downdraughtColumns.js';
import { createSeaState, swellPhaseAt } from './seaState.js';
import { createGoalState, updateGoals, canLand, stageInfo, goalsDone, goalsTotal } from './missionGoals.js';
import { openDecision, resolveDecision, decisionActive } from './sortieDecisions.js';
import { bingoInfo } from './fuelPlanner.js';
import { gradeTouchdown, stabilityScore } from './landingGrader.js';
import { applyDamage, isAirframeLost, airframePct } from './damageModel.js';
import { classifyIncident, buildCrash } from './crashInvestigator.js';
import { recordFromState } from './touchdownRecorder.js';
import { radioLine } from './radioScript.js';
import { readBest, writeBest, readSeed, writeSeed } from './saveSlots.js';
import { applyTurnaround } from './turnaroundEconomy.js';
import { seeStormEye } from './featLedger.js';
import { sumParts, formatScore } from './scoreLedger.js';
import { gateForSortie, speedError } from './speedGates.js';
import { turnaroundCardAt } from './screens.js';

const params = new URLSearchParams(window.location.search);
const shotParam = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const jumpParam = Number.parseInt(params.get('sortie') ?? '', 10);
let seed = Number.isInteger(seedParam) ? seedParam : (readSeed(9) || 9);
let best = readBest();

const canvas = document.getElementById('game');
const statusEl = document.getElementById('status');
const renderer = createRenderer(canvas);
const input = createInput(canvas);
const sound = createSound();

let mode = 'hangar';
let campaign = createCampaign(seed);
campaign.best = best;
let flight = null;
let failCrash = null;
let campaignSnapshot = null;
let gustCells = [];
let downdraughts = [];
let sea = null;
let bingoAsked = false;
let goAroundAsked = false;
let ui = { hovered: null, selected: null };
let accumulator = 0;
let lastNow = 0;
let soundStarted = false;
let sceneT = 0;

function announce(msg) {
  if (statusEl) statusEl.textContent = msg;
}

function clone(obj) {
  return JSON.parse(JSON.stringify(obj));
}

function setRadio(state, text) {
  const clean = String(text || '').replace(/^HANH:\s*/i, '');
  state.radio = { text: clean, t: state.t };
}

function buildRealDebriefParts(c) {
  const totals = campaignTotals(c);
  const parts = {
    rescues: totals.rescued * 9000,
    rings: Math.round((c.score || 0) * 0.18),
    clean: totals.clean * 1000,
    ladder: totals.ladder * 2000,
    landing: 40000,
    feats: totals.feats * 2500,
    fuel: totals.fuel * 100,
    storm: totals.stormEyes * 1500,
  };
  let sum = sumParts(parts);
  let rem = (c.score || 0) - sum;
  if (rem >= 0) {
    parts.speed = rem;
  } else {
    const cut = Math.min(parts.rings, -rem);
    parts.rings -= cut;
    rem += cut;
    if (rem < 0) {
      const cut2 = Math.min(parts.rescues, -rem);
      parts.rescues -= cut2;
      rem += cut2;
    }
    parts.speed = Math.max(0, rem);
  }
  return parts;
}

function enterHangar() {
  mode = 'hangar';
  campaign = createCampaign(seed);
  campaign.best = best;
  flight = null;
  failCrash = null;
  ui = { hovered: null, selected: null };
  announce(`Hangar. Ninth Bell Airlift. Seed ${seed}. Press Enter to start sortie 1.`);
}

function beginSortie() {
  const sortie = currentSortie(campaign);
  flight = startSortie(campaign);
  flight.goals = createGoalState(sortie);
  flight.landfallSec = campaign.landfallSec;
  flight._nextRec = 0;
  flight._pendingEvent = '';
  flight.stability = { label: 'STABLE', score: 86, stable: true };
  gustCells = createGustCells(sortie);
  downdraughts = createDowndraughts(sortie);
  sea = createSeaState(sortie.swell, sortie.lane, 0.05);
  bingoAsked = false;
  goAroundAsked = false;
  failCrash = null;
  mode = 'flight';
  setRadio(flight, radioLine('intro', { story: sortie.story }));
  announce(`Sortie ${sortie.id} of 9. ${sortie.name}. ${sortie.story}`);
}

function startSortieFresh() {
  campaignSnapshot = clone(campaign);
  beginSortie();
}

function retrySortie() {
  if (campaignSnapshot) campaign = clone(campaignSnapshot);
  beginSortie();
}

function enterTurnaround() {
  mode = 'turnaround';
  ui = { hovered: null, selected: null };
  announce(`Turnaround at Cua Van. Pick one of three. Landfall ${Math.floor(campaign.landfallSec / 60)} minutes.`);
}

function enterDebrief() {
  mode = 'debrief';
  campaign.completed = true;
  campaign.debriefParts = buildRealDebriefParts(campaign);
  announce(`Everyone home. ${campaign.rescued} of 9 rescued. Final score ${campaign.score}.`);
}

function finishSortie(result, incident) {
  const sortie = sortieById(flight.sortieId);
  const prevBest = best;
  recordSortie(campaign, flight, {
    landing: result,
    grade: result.grade,
    letter: result.letter,
    landingScore: result.score,
    incident,
    crash: false,
  });
  if (campaign.score > prevBest) {
    best = campaign.score;
    writeBest(best);
    campaign.newBest = true;
  } else {
    campaign.newBest = false;
  }
  campaign.best = best;
  if (sortie.id >= 9) {
    campaign.completed = true;
    campaign.debriefParts = buildRealDebriefParts(campaign);
    enterDebrief();
  } else {
    advanceSortie(campaign);
    enterTurnaround();
  }
}

function failFlight(crash) {
  failCrash = crash;
  mode = 'fail';
  sound.chime('bad');
  announce(`${crash.title}. ${crash.detail} Press R to retry or Escape for hangar.`);
}

function handleTouchdown() {
  const sortie = sortieById(flight.sortieId);
  const phase = swellPhaseAt(sea, flight.t, sortie.lane);
  const metrics = landingMetrics(flight, phase);
  let result = gradeTouchdown(metrics);
  if (flight.bounceCount >= 2 && result.grade === 'BOUNCE') {
    result = { ...result, grade: 'HARD', letter: 'B', bounce: false, notes: [...result.notes, 'SECOND BOUNCE'] };
  }
  if (flight.porpoiseCount >= 2 && result.grade === 'PORPOISE') {
    result = { ...result, grade: 'HARD', letter: 'B', porpoise: false, notes: [...result.notes, 'SECOND PORPOISE'] };
  }

  if (result.crash) {
    flight.crashed = true;
    flight.crashReason = result.waterLoop ? 'WATER LOOP' : 'HARD SINK';
    flight.recorder.event('CRASH', flight.t, { reason: flight.crashReason });
    const crash = buildCrash({
      reason: flight.crashReason,
      speedKt: flight.speed,
      crabDeg: metrics.crabDeg,
      bankDeg: flight.bank,
      floatL: flight.floatL,
      floatR: flight.floatR,
      sinkFpm: result.sinkFpm,
    });
    failFlight(crash);
    return;
  }

  if (result.bounce || result.porpoise) {
    // Recoverable: bounce or porpoise, apply half damage, go around the pattern once more.
    const half = { gear: Math.round(result.damage.gear * 0.5), hull: Math.round(result.damage.hull * 0.5) };
    applyDamage(flight, half);
    if (result.bounce) {
      flight.bounceCount += 1;
      flight.altitude = 24 + flight.bounceCount * 4;
      flight.sinkFpm = -130;
      flight.speed = Math.max(56, flight.speed - 5);
      flight.recorder.event('BOUNCE', flight.t, { sink: result.sinkFpm });
      setRadio(flight, 'She bounced! Hold her off, ease the power, set her down again.');
    } else {
      flight.porpoiseCount += 1;
      flight.altitude = 18;
      flight.sinkFpm = -90;
      flight.pitch = 4;
      flight.bank = 0;
      flight.recorder.event('PORPOISE', flight.t, { sink: result.sinkFpm });
      setRadio(flight, 'Float dig! Ease back, keep the nose up, do not let her porpoise.');
    }
    sound.chime('warn');
    return;
  }

  // Final touchdown.
  const before = { hull: flight.hull, floatL: flight.floatL, floatR: flight.floatR };
  let dmg = { ...result.damage };
  if (flight.hardRisk) {
    dmg = { gear: Math.round(dmg.gear * 1.35), hull: Math.round(dmg.hull * 1.35) };
  }
  applyDamage(flight, dmg);
  result.damage = dmg;
  const incident = classifyIncident({
    grade: result.grade,
    sinkFpm: result.sinkFpm,
    gearBefore: 100,
    hullBefore: before.hull,
    floatLBefore: before.floatL,
    floatRBefore: before.floatR,
    damage: dmg,
    swellPhase: result.swellPhase,
    speedKt: result.speedKt,
    offsetM: result.offsetM,
    crabDeg: result.crabDeg,
    notes: result.notes,
  });
  flight.landed = true;
  flight.altitude = 0;
  flight.sinkFpm = result.sinkFpm;
  flight.speed = result.speedKt;
  flight.landingResult = result;
  flight.incident = incident;
  flight.recorder.event('TOUCHDOWN', flight.t, { grade: result.grade, sink: result.sinkFpm });
  recordFromState(flight.recorder, flight.t, flight, 'TOUCHDOWN');
  setRadio(flight, incident.radio);
  sound.chime(result.grade === 'GREASER' || result.grade === 'FIRM' ? 'good' : 'warn');
  if (isAirframeLost(flight)) {
    failFlight(buildCrash({ reason: 'AIRFRAME', speedKt: flight.speed, crabDeg: result.crabDeg, bankDeg: flight.bank, floatL: flight.floatL, floatR: flight.floatR }));
    return;
  }
  finishSortie(result, incident);
}

function pushRecorder(eventLabel = '') {
  if (!flight) return;
  while (flight.t >= flight._nextRec) {
    const label = eventLabel || flight._pendingEvent || '';
    recordFromState(flight.recorder, flight._nextRec, flight, label);
    if (label) flight._pendingEvent = '';
    flight._nextRec += 1 / TUNING.recorderHz;
  }
}

function handleFlightEvents(events, sortie) {
  for (const e of events) {
    if (e.type === 'ringThreaded') {
      flight._pendingEvent = `RING ${e.ring.number}`;
      flight.recorder.event('RING', flight.t, { number: e.ring.number });
      setRadio(flight, radioLine('ring', { ringNumber: e.ring.number }));
      sound.chime('good');
    } else if (e.type === 'ringMissed') {
      flight._pendingEvent = `MISS ${e.ring.number}`;
      flight.recorder.event('MISS', flight.t, { number: e.ring.number, reason: e.reason });
      setRadio(flight, radioLine('ringMiss', { reason: e.reason }));
      sound.chime('warn');
    } else if (e.type === 'cleanTurn') {
      flight._pendingEvent = 'CLEAN';
      flight.recorder.event('CLEAN', flight.t, { bank: e.bank });
      setRadio(flight, radioLine('clean'));
      sound.chime('good');
    } else if (e.type === 'sloppyTurn') {
      flight.recorder.event('SLOPPY', flight.t, { bank: e.bank });
      setRadio(flight, radioLine('sloppy'));
      sound.chime('warn');
    } else if (e.type === 'stall') {
      flight.recorder.event('STALL', flight.t, {});
      setRadio(flight, 'Stall buffet! Nose down, add power, get the speed back.');
      sound.chime('warn');
    } else if (e.type === 'overspeed') {
      flight.recorder.event('OVERSPEED', flight.t, {});
      setRadio(flight, 'Overspeed shake! Ease the throttle back.');
      sound.chime('warn');
    } else if (e.type === 'speedHold') {
      sound.chime('ok');
    }
  }
  void sortie;
}

function updateFlight(dt) {
  if (!flight) return;
  const sortie = sortieById(flight.sortieId);
  const axes = input.axes();

  // Decision pause: the world holds while the priced choice is open.
  if (decisionActive(flight)) {
    return;
  }

  const routeFraction = flight.routeNm / Math.max(0.01, flight.routeTotalNm);
  const gust = gustAt(gustCells, sortie, routeFraction, flight.t);
  const downdraught = downdraughtAt(downdraughts, routeFraction, flight.t);
  const { events } = stepFlight(flight, axes, dt, { sortie, gust, downdraught });
  handleFlightEvents(events, sortie);

  // Keep the boat off the water until the final stage.
  if (!canLand(flight, sortie) && flight.altitude < 32) {
    flight.altitude = 32;
    flight.sinkFpm = Math.min(flight.sinkFpm, 0);
    flight.pitch = Math.max(flight.pitch, 0);
    if (flight.speed < 66) flight.speed = 66;
  }

  // Stage and goals.
  const stage = stageInfo(sortie, flight.ringIndex);
  flight.stageIndex = stage.index;
  updateGoals(flight, null);
  flight.goalsDone = goalsDone(flight);
  flight.goalsTotal = goalsTotal(flight);

  // Storm eye on the last two sorties.
  if (sortie.id >= 8 && routeFraction > 0.48 && !flight.stormEyeSeen) {
    flight.stormEyeSeen = true;
    flight._pendingEvent = 'STORM EYE';
    flight.recorder.event('STORM EYE', flight.t, {});
    seeStormEye(campaign.feats, `eye${sortie.id - 5}`);
    setRadio(flight, radioLine('stormEye'));
    sound.chime('good');
  }

  // Stability is continuous: glideslope, speed gate, sink, bank, gust, downdraught.
  const landingGate = gateForSortie(sortie.id, flight.upgrades).landing;
  flight.stability = stabilityScore({
    glideslopeError: Math.abs(flight.sinkFpm) - 220,
    speedError: speedError(flight.speed, landingGate),
    sinkFpm: flight.sinkFpm,
    bankDeg: flight.bank,
    gustKt: flight.gust,
    downdraught: flight.downdraught,
  });

  // Apply decision clock effects.
  if (flight.landfallPenaltySec) {
    campaign.landfallSec = Math.max(0, campaign.landfallSec - flight.landfallPenaltySec);
    flight.landfallPenaltySec = 0;
  }
  if (flight.landfallBonusSec) {
    campaign.landfallSec += flight.landfallBonusSec;
    flight.landfallBonusSec = 0;
  }
  flight.landfallSec = campaign.landfallSec;

  // Bingo fuel decision.
  if (!bingoAsked && !flight.landed && !flight.crashed && bingoInfo(flight).bingo && !flight.decision) {
    bingoAsked = true;
    openDecision(flight, 'bingo', { fuelKg: Math.round(flight.fuelKg) });
    setRadio(flight, radioLine('bingo'));
    sound.chime('warn');
  }

  // Go around decision on a hard, unstable approach.
  if (!goAroundAsked && canLand(flight, sortie) && flight.sinkFpm > 620 && !flight.landed && !flight.crashed && !flight.decision) {
    goAroundAsked = true;
    openDecision(flight, 'goAround', { sinkFpm: Math.round(flight.sinkFpm) });
    setRadio(flight, radioLine('goAround'));
    sound.chime('warn');
  }

  // Storm clock.
  campaign.landfallSec = Math.max(0, campaign.landfallSec - dt * TUNING.stormClockRate);
  flight.landfallSec = campaign.landfallSec;
  if (campaign.landfallSec <= 0) {
    mode = 'campaignFail';
    campaign.failed = 'WALL';
    announce('The wall caught Hai Au 07. Press R to retry the campaign or Escape for hangar.');
    return;
  }

  // Fuel / airframe losses.
  if (flight.fuelKg <= 0) {
    failFlight(buildCrash({ reason: 'DRY TANK', speedKt: flight.speed, crabDeg: 0, bankDeg: flight.bank, floatL: flight.floatL, floatR: flight.floatR }));
    return;
  }
  if (isAirframeLost(flight)) {
    failFlight(buildCrash({ reason: 'AIRFRAME', speedKt: flight.speed, crabDeg: 0, bankDeg: flight.bank, floatL: flight.floatL, floatR: flight.floatR }));
    return;
  }

  // Touchdown.
  if (flight.altitude <= 0.5 && canLand(flight, sortie) && !flight.landed && !flight.crashed) {
    handleTouchdown();
    return;
  }

  // 10 Hz recorder.
  pushRecorder();
  sound.update(flight);
}

function handleFlightActions(actions) {
  for (const action of actions) {
    if (action === 'pause') {
      if (flight && !flight.landed && !flight.crashed) {
        flight.paused = !flight.paused;
        announce(flight.paused ? 'Paused.' : 'Playing.');
      }
    } else if (action === 'hangar') {
      enterHangar();
      return;
    } else if (action === 'retry' && (flight?.paused || mode === 'fail')) {
      retrySortie();
      return;
    } else if (action === 'view') {
      if (flight) flight.view = flight.view === 'cockpit' ? 'chase' : 'cockpit';
    } else if (action === 'gear') {
      if (flight && !flight.paused) toggleGear(flight);
    } else if (action === 'flaps') {
      if (flight && !flight.paused) toggleFlaps(flight);
    } else if (action === 'chart') {
      if (flight) flight.chartOpen = !flight.chartOpen;
    } else if (action === 'action') {
      if (flight && !flight.paused && !decisionActive(flight)) {
        if (dropFlare(flight)) {
          setRadio(flight, 'Flare away. Lane lit.');
          sound.chime('ok');
        }
      }
    } else if (action === 'pick1' || action === 'pick2') {
      if (flight && decisionActive(flight)) {
        const key = action === 'pick1' ? 1 : 2;
        const entry = resolveDecision(flight, key);
        if (entry) {
          if (entry.id === 'bingo') {
            setRadio(flight, entry.key === 1 ? 'Straight in. Two rings dropped, thirty seconds saved.' : 'Press on. Reserve tapped to 99 kilograms spare.');
          } else if (entry.id === 'goAround') {
            setRadio(flight, entry.key === 1 ? 'Going around. Twenty-five kilograms and ninety seconds.' : 'Continuing. Hard risk accepted.');
          }
          sound.chime('ok');
        }
      }
    } else if (action === 'confirm') {
      if (flight && flight.paused) flight.paused = false;
    }
  }
}

function confirmTurnaround() {
  if (mode !== 'turnaround' || !ui.selected) return;
  const res = applyTurnaround(campaign, ui.selected);
  if (campaign.failed || campaign.landfallSec <= 0) {
    mode = 'campaignFail';
    announce('The wall caught Hai Au 07 during turnaround. Press R to retry the campaign.');
    return;
  }
  sound.chime('good');
  startSortieFresh();
  void res;
}

function handleTurnaroundActions(actions) {
  const hover = turnaroundCardAt(input.pointer.x, input.pointer.y);
  ui.hovered = hover;
  for (const action of actions) {
    if (action === 'hangar') {
      enterHangar();
      return;
    } else if (action === 'pick1' || action === 'pick2' || action === 'pick3') {
      const id = action === 'pick1' ? 'refuel' : action === 'pick2' ? 'repair' : 'refit';
      if (ui.selected === id) confirmTurnaround();
      else ui.selected = id;
      if (mode !== 'turnaround') return;
    } else if (action === 'confirm') {
      if (ui.selected) confirmTurnaround();
      if (mode !== 'turnaround') return;
    } else if (action === 'click') {
      if (hover) {
        if (ui.selected === hover) confirmTurnaround();
        else ui.selected = hover;
        if (mode !== 'turnaround') return;
      }
    }
  }
}

function handleDebriefActions(actions) {
  for (const action of actions) {
    if (action === 'hangar' || action === 'confirm') {
      enterHangar();
      return;
    } else if (action === 'retry') {
      campaign = createCampaign(seed);
      campaign.best = best;
      startSortieFresh();
      return;
    } else if (action === 'seed') {
      seed = (seed + 1) >>> 0;
      writeSeed(seed);
      enterHangar();
      return;
    }
  }
}

function handleFailActions(actions) {
  for (const action of actions) {
    if (action === 'retry' || action === 'confirm') {
      retrySortie();
      return;
    } else if (action === 'hangar') {
      enterHangar();
      return;
    }
  }
}

function handleCampaignFailActions(actions) {
  for (const action of actions) {
    if (action === 'retry' || action === 'confirm') {
      campaign = createCampaign(seed);
      campaign.best = best;
      startSortieFresh();
      return;
    } else if (action === 'hangar') {
      enterHangar();
      return;
    }
  }
}

function handleHangarActions(actions) {
  for (const action of actions) {
    if (action === 'confirm' || action === 'click') {
      startSortieFresh();
      return;
    } else if (action === 'seed') {
      seed = (seed + 1) >>> 0;
      writeSeed(seed);
      campaign = createCampaign(seed);
      campaign.best = best;
      return;
    }
  }
}

function buildScene() {
  if (mode === 'flight') {
    return { screen: 'flight', state: flight, campaign, sortie: currentSortie(campaign), ui: {} };
  }
  if (mode === 'fail') {
    return { screen: 'fail', state: flight, campaign, sortie: currentSortie(campaign), ui: {}, crash: failCrash };
  }
  if (mode === 'turnaround') {
    return { screen: 'turnaround', state: null, campaign, sortie: currentSortie(campaign), ui: { ...ui }, t: sceneT };
  }
  if (mode === 'debrief') {
    return { screen: 'debrief', state: null, campaign, sortie: sortieById(9), ui: {}, t: sceneT };
  }
  if (mode === 'campaignFail') {
    return { screen: 'campaignFail', state: null, campaign, sortie: currentSortie(campaign), ui: {}, t: sceneT };
  }
  return { screen: 'hangar', state: null, campaign, sortie: currentSortie(campaign), ui: { best }, t: sceneT };
}

function update(dt) {
  const actions = input.takeActions();
  if (actions.length > 0 && !soundStarted) {
    soundStarted = true;
    sound.start();
  }
  sceneT += dt;
  if (mode === 'hangar') {
    handleHangarActions(actions);
  } else if (mode === 'flight') {
    handleFlightActions(actions);
    if (mode === 'flight') {
      if (flight && flight.paused) return;
      updateFlight(dt);
    }
  } else if (mode === 'turnaround') {
    handleTurnaroundActions(actions);
  } else if (mode === 'debrief') {
    handleDebriefActions(actions);
  } else if (mode === 'fail') {
    handleFailActions(actions);
  } else if (mode === 'campaignFail') {
    handleCampaignFailActions(actions);
  }
}

function frame(now) {
  requestAnimationFrame(frame);
  if (!lastNow) lastNow = now;
  const dt = Math.min(0.25, (now - lastNow) / 1000);
  lastNow = now;
  accumulator += dt;
  let guard = 0;
  while (accumulator >= STEP && guard < 8) {
    update(STEP);
    accumulator -= STEP;
    guard += 1;
  }
  if (guard >= 8) accumulator = 0;
  const scene = buildScene();
  if (mode === 'flight' && flight) scene.t = flight.t;
  else scene.t = sceneT;
  renderer.draw(scene, now);
}

function runShot(name) {
  const scene = stageShot(name, seed);
  if (!scene) {
    announce('Unknown shot. Starting hangar.');
    enterHangar();
    runGame();
    return;
  }
  let baseT = scene.screen === 'flight' ? scene.state.t : 0;
  let frames = 0;
  let last = 0;
  function paint(now) {
    requestAnimationFrame(paint);
    if (!last) last = now;
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    baseT += dt;
    if (scene.screen === 'flight') scene.state.t = baseT;
    scene.t = baseT;
    renderer.draw(scene, now);
    frames += 1;
    if (frames >= 3) window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  // Optional dev jump: ?sortie=N starts at sortie N with earlier sorties marked S.
  if (Number.isInteger(jumpParam) && jumpParam >= 1 && jumpParam <= SORTIES.length) {
    campaign = createCampaign(seed);
    campaign.best = best;
    for (let i = 1; i < jumpParam; i += 1) {
      const row = campaign.board[i - 1];
      row.grade = 'S';
      row.status = 'done';
      campaign.rescued += 1;
      campaign.totalCleanTurns += 4;
      campaign.totalRingsThreaded += SORTIES[i - 1].rings;
      campaign.totalRingAttempts += SORTIES[i - 1].rings;
      campaign.scoreParts.banked += 24000;
      campaign.score = campaign.scoreParts.banked;
    }
    campaign.sortieIndex = jumpParam - 1;
    campaign.sortieId = jumpParam;
    campaign.board[jumpParam - 1].status = 'next';
    campaign.landfallSec = Math.max(300, 3600 - (jumpParam - 1) * 240);
    startSortieFresh();
  } else {
    enterHangar();
  }
  requestAnimationFrame(frame);
}

// Debug/automation surface (read-only plus a few test helpers). Not used by normal play.
window.__airlift = {
  get mode() { return mode; },
  get seed() { return seed; },
  get best() { return best; },
  get campaign() { return campaign; },
  get flight() { return flight; },
  snapshot() {
    return {
      mode,
      seed,
      best,
      sortieId: campaign.sortieId,
      rescued: campaign.rescued,
      score: campaign.score,
      landfallSec: campaign.landfallSec,
      modeState: flight ? { speed: flight.speed, altitude: flight.altitude, throttle: flight.throttle, landed: flight.landed, crashed: flight.crashed } : null,
    };
  },
  enterHangar,
  startSortieFresh,
  retrySortie,
  confirmTurnaround,
  selectTurnaround(id) { ui.selected = id; ui.hovered = id; },
};

if (shotParam) {
  runShot(shotParam);
} else {
  runGame();
}
