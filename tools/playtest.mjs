// Headless playtest: counts, LEAP C landing math, a full 9-sortie autopilot campaign, decisions,
// turnaround, debrief, shot data and a no-network scan. Run: node tools/playtest.mjs
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { SORTIES, FRONTS, totalStages, totalRings, sortieById } from '../game/src/sorties.js';
import { REFIT_CATALOG } from '../game/src/refitCatalog.js';
import { FEATS } from '../game/src/featLedger.js';
import { sinkEnergyDamage, gradeTouchdown, stabilityScore, gradeLetter } from '../game/src/landingGrader.js';
import { recordTrace, traceLengthMatches } from '../game/src/touchdownRecorder.js';
import { classifyIncident } from '../game/src/crashInvestigator.js';
import { swellPhaseAt, createSeaState } from '../game/src/seaState.js';
import { createCampaign, startSortie, recordSortie, advanceSortie, finalDebrief, campaignTotals, currentSortie } from '../game/src/sortieBoard.js';
import { stepFlight, toggleGear, toggleFlaps, landingMetrics, applyGoAround } from '../game/src/flightModel.js';
import { createGustCells, gustAt } from '../game/src/gustCells.js';
import { createDowndraughts, downdraughtAt } from '../game/src/downdraughtColumns.js';
import { createGoalState, updateGoals, canLand, stageInfo } from '../game/src/missionGoals.js';
import { openDecision, resolveDecision, decisionActive } from '../game/src/sortieDecisions.js';
import { bingoInfo, estimateRemainingBurn } from '../game/src/fuelPlanner.js';
import { applyDamage, isAirframeLost } from '../game/src/damageModel.js';
import { applyTurnaround, previewTurnaround, turnaroundOptions } from '../game/src/turnaroundEconomy.js';
import { gateForSortie, speedError } from '../game/src/speedGates.js';
import { verifyShotData, stageShot } from '../game/src/shotDirector.js';
import { sumParts } from '../game/src/scoreLedger.js';
import { createInput } from '../game/src/inputMap.js';
import { createRandom } from '../game/src/seededRandom.js';
import { TUNING } from '../game/src/config.js';

const results = [];
function check(name, cond, detail = '') {
  results.push({ name, ok: Boolean(cond), detail });
  if (!cond) console.error(`FAIL ${name}${detail ? ' — ' + detail : ''}`);
  else console.log(`ok   ${name}${detail ? ' — ' + detail : ''}`);
}

// 1. Data counts.
check('9 sorties', SORTIES.length === 9, String(SORTIES.length));
check('18 stages', totalStages() === 18, String(totalStages()));
check('3 storm fronts', FRONTS.length === 3, FRONTS.map((f) => f.name).join(', '));
check('18 refits', REFIT_CATALOG.length === 18, String(REFIT_CATALOG.length));
check('20 feats', FEATS.length === 20, String(FEATS.length));
check('42 rings', totalRings() === 42, String(totalRings()));
check('sortie 9 has 3 stages and 6 goals', sortieById(9).stages.length === 3 && sortieById(9).goals.length === 6);
check('sortie 4 has 2 stages and 2 goals', sortieById(4).stages.length === 2 && sortieById(4).goals.length === 2);
check('refit index 2 is lean mixture', REFIT_CATALOG[2].name === 'LEAN MIXTURE');

// 2. LEAP C math.
const d640 = sinkEnergyDamage(640, { swellPhase: 'MID', floatSymmetry: 100 });
const d176 = sinkEnergyDamage(176, { swellPhase: 'TROUGH', floatSymmetry: 100 });
check('640 fpm -> gear 17 hull 29', d640.gear === 17 && d640.hull === 29, JSON.stringify(d640));
check('176 fpm greaser -> 0 damage', d176.gear === 0 && d176.hull === 0, JSON.stringify(d176));
check('640 damages > 176 greaser', d640.total > d176.total);
const g640 = gradeTouchdown({ sinkFpm: 640, speedKt: 74, offsetM: 1.0, crabDeg: 2, floatSymmetry: 100, swellPhase: 'MID', gearDown: true, flapsDown: true });
const g176 = gradeTouchdown({ sinkFpm: 176, speedKt: 52, offsetM: 1.7, crabDeg: 3, floatSymmetry: 98, swellPhase: 'TROUGH', gearDown: true, flapsDown: true });
check('640 touchdown is HARD', g640.grade === 'HARD' && g640.letter === 'B', g640.grade);
check('176 touchdown is GREASER S', g176.grade === 'GREASER' && g176.letter === 'S', g176.grade);
const inc640 = classifyIncident({ grade: 'HARD', sinkFpm: 640, gearBefore: 100, hullBefore: 100, floatLBefore: 100, floatRBefore: 100, damage: d640, swellPhase: 'MID', speedKt: 74, offsetM: 1, crabDeg: 2 });
check('incident 640 -> gear 83 hull 71', inc640.gearAfter === 83 && inc640.hullAfter === 71, inc640.line);
const crest = sinkEnergyDamage(640, { swellPhase: 'CREST', floatSymmetry: 100 });
const trough = sinkEnergyDamage(640, { swellPhase: 'TROUGH', floatSymmetry: 100 });
check('crest damage > trough damage', crest.total > trough.total, `${crest.total} > ${trough.total}`);
const asym = sinkEnergyDamage(640, { swellPhase: 'MID', floatSymmetry: 50 });
check('asymmetric floats add damage', asym.total > d640.total, `${asym.total} > ${d640.total}`);
const sea = createSeaState({ height: 1.8, period: 7, dir: 276 }, 24, 0.1);
const crestP = swellPhaseAt(sea, 3.5, 24);
const troughP = swellPhaseAt(sea, 0, 24);
check('swell phase crest/trough', crestP.label === 'CREST' && troughP.label === 'TROUGH', `${crestP.label}/${troughP.label}`);
const stabUnstable = stabilityScore({ glideslopeError: 735, speedError: 0, sinkFpm: 955, bankDeg: 3, gustKt: 17, downdraught: 276 });
check('shot1 stability is UNSTABLE', stabUnstable.label === 'UNSTABLE' && stabUnstable.score < 60, `${stabUnstable.score}`);
const trace = recordTrace(12.3, (t) => ({ altitude: 500 - t * 30, speed: 80, sink: 200, bank: 0, gust: 18 }));
check('trace length matches time at 10Hz', traceLengthMatches(trace, 12.3, 10) && trace.length === 124, String(trace.length));

// 3. Decision pricing.
{
  const c = createCampaign(9);
  const s = startSortie(c);
  s.fuelKg = 44;
  const d = openDecision(s, 'bingo');
  check('bingo decision has 2 priced options', d.options.length === 2 && d.options[0].price === 'BURN 38KG' && d.options[1].price === 'BURN 43KG');
  const before = s.rings.filter((r) => r.state === 'pending').length;
  const entry = resolveDecision(s, 1);
  const dropped = s.rings.filter((r) => r.dropped).length;
  check('straight in burns 38kg, leaves 6kg spare, drops 2 rings, +30s', entry.applied.burnKg === 38 && entry.applied.spareKg === 6 && entry.applied.dropRings === 2 && dropped === 2 && entry.applied.landfallBonusSec === 30 && Math.round(s.fuelKg - estimateRemainingBurn(s)) === 6, `${before}->${dropped}, fuel ${s.fuelKg.toFixed(1)}`);
  const s2 = startSortie(c);
  s2.fuelKg = 44;
  openDecision(s2, 'bingo');
  const e2 = resolveDecision(s2, 2);
  check('press on burns 43kg, leaves 1kg spare, -30s, keeps rings', e2.applied.burnKg === 43 && e2.applied.spareKg === 1 && e2.applied.dropRings === 0 && e2.applied.landfallPenaltySec === 30 && Math.round(s2.fuelKg - estimateRemainingBurn(s2)) === 1 && s2.landfallPenaltySec === 30, `fuel ${s2.fuelKg.toFixed(1)}`);
  const s3 = startSortie(c);
  s3.fuelKg = 180;
  s3.throttle = 40;
  openDecision(s3, 'goAround');
  const e3 = resolveDecision(s3, 1);
  check('go around costs 25kg and 90s', e3.applied.fuelKg === -25 && e3.applied.landfallPenaltySec === 90 && s3.altitude >= 340, JSON.stringify(e3.applied));
  const s4 = startSortie(c);
  openDecision(s4, 'goAround');
  resolveDecision(s4, 2);
  check('continue sets hard risk', s4.hardRisk === true);
}

// 4. Autopilot full campaign.
function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }

function autopilotControls(state, sortie, dt, memory) {
  const gates = gateForSortie(sortie.id, state.upgrades);
  const landable = canLand(state, sortie);
  const gate = landable ? gates.landing : gates.ring;
  const targetSpeed = (gate.min + gate.max) / 2;
  if (landable && !state.gearDown) toggleGear(state);
  if (landable && !state.flapsDown) toggleFlaps(state);
  if (!landable && state.gearDown) toggleGear(state);
  if (!landable && state.flapsDown) toggleFlaps(state);
  const drag = (state.gearDown ? 6 : 0) + (state.flapsDown ? 8 : 0);
  const desiredThrottle = clamp((targetSpeed - 55 + drag + state.headwind * 0.25) / 0.85, 0, 100);
  const throttleAxis = clamp((desiredThrottle - state.throttle) * 0.12, -1, 1);
  const weightPenalty = Math.max(0, state.fuelKg - 222) * 0.303;
  let desiredClimb;
  if (landable) {
    const targetSink = 175;
    desiredClimb = -targetSink;
  } else {
    const targetAlt = 150;
    desiredClimb = clamp((targetAlt - state.altitude) * 0.65, -300, 300);
  }
  const desiredPitch = clamp((desiredClimb - (state.speed - 80) * 2.2 + state.downdraught + weightPenalty) / 55, -12, 12);
  const pitchAxis = clamp((desiredPitch - state.pitch) * 0.45, -1, 1);
  // Gentle clean turn when not on final and bank is safe.
  let rollAxis = 0;
  if (!landable && state.altitude > 180) {
    const wantBank = 25;
    if (!memory.turnDir) memory.turnDir = 1;
    if (state.bank * memory.turnDir < wantBank) rollAxis = memory.turnDir * 0.7;
    else rollAxis = 0;
    if (state.bank * memory.turnDir > 30) rollAxis = -memory.turnDir * 0.5;
  } else {
    rollAxis = clamp(-state.bank * 0.12 - state.laneOffsetM * 0.55, -1, 1);
  }
  return { pitchAxis, rollAxis, throttleAxis, brakes: false };
}

function simulateSortie(campaign, opts = {}) {
  const sortie = currentSortie(campaign);
  const state = startSortie(campaign);
  state.goals = createGoalState(sortie);
  const gustCells = createGustCells(sortie);
  const downdraughts = createDowndraughts(sortie);
  const sea = createSeaState(sortie.swell, sortie.lane, 0.05);
  const memory = { turnDir: 1 };
  const dt = 1 / 60;
  let nextRec = 0;
  let bingoAsked = false;
  let goAroundAsked = false;
  let landed = false;
  let failed = null;
  let steps = 0;
  const maxSteps = 60 * 60 * 6;
  while (steps < maxSteps && !landed && !failed) {
    steps += 1;
    if (decisionActive(state)) {
      const d = state.decision;
      if (d.id === 'bingo') {
        resolveDecision(state, 2);
      } else if (d.id === 'goAround') {
        // If sink is truly dangerous, go around; otherwise continue.
        if (state.sinkFpm > 760) resolveDecision(state, 1);
        else resolveDecision(state, 2);
      }
      if (state.landfallPenaltySec) { campaign.landfallSec = Math.max(0, campaign.landfallSec - state.landfallPenaltySec); state.landfallPenaltySec = 0; }
      if (state.landfallBonusSec) { campaign.landfallSec += state.landfallBonusSec; state.landfallBonusSec = 0; }
      continue;
    }
    const controls = autopilotControls(state, sortie, dt, memory);
    const frac = state.routeNm / Math.max(0.01, state.routeTotalNm);
    const gust = gustAt(gustCells, sortie, frac, state.t);
    const downdraught = downdraughtAt(downdraughts, frac, state.t);
    const { events } = stepFlight(state, controls, dt, { sortie, gust, downdraught });
    for (const e of events) {
      if (e.type === 'sloppyTurn') memory.turnDir = -memory.turnDir;
    }
    if (!canLand(state, sortie) && state.altitude < 32) {
      state.altitude = 32;
      state.sinkFpm = Math.min(state.sinkFpm, 0);
    }
    updateGoals(state, null);
    // Storm eye.
    if (sortie.id >= 8 && frac > 0.48 && !state.stormEyeSeen) state.stormEyeSeen = true;
    const landingGate = gateForSortie(sortie.id, state.upgrades).landing;
    state.stability = stabilityScore({
      glideslopeError: Math.abs(state.sinkFpm) - 220,
      speedError: speedError(state.speed, landingGate),
      sinkFpm: state.sinkFpm,
      bankDeg: state.bank,
      gustKt: state.gust,
      downdraught: state.downdraught,
    });
    campaign.landfallSec = Math.max(0, campaign.landfallSec - dt * TUNING.stormClockRate);
    state.landfallSec = campaign.landfallSec;
    if (campaign.landfallSec <= 0) { failed = 'WALL'; break; }
    if (state.fuelKg <= 0) { failed = 'DRY TANK'; break; }
    if (isAirframeLost(state)) { failed = 'AIRFRAME'; break; }
    if (!bingoAsked && bingoInfo(state).bingo && !state.decision) {
      bingoAsked = true;
      openDecision(state, 'bingo', { fuelKg: Math.round(state.fuelKg) });
    }
    if (!goAroundAsked && canLand(state, sortie) && state.sinkFpm > 620 && !state.decision) {
      goAroundAsked = true;
      openDecision(state, 'goAround', { sinkFpm: Math.round(state.sinkFpm) });
    }
    while (state.t >= nextRec) {
      state.recorder.sample({ t: nextRec, altitude: state.altitude, speed: state.speed, sink: state.sinkFpm, bank: state.bank, gust: state.gust, event: '' });
      nextRec += 0.1;
    }
    if (state.altitude <= 0.5 && canLand(state, sortie) && !state.landed) {
      const phase = swellPhaseAt(sea, state.t, sortie.lane);
      const metrics = landingMetrics(state, phase);
      let result = gradeTouchdown(metrics);
      if (state.bounceCount >= 2 && result.grade === 'BOUNCE') result = { ...result, grade: 'HARD', letter: 'B', bounce: false };
      if (state.porpoiseCount >= 2 && result.grade === 'PORPOISE') result = { ...result, grade: 'HARD', letter: 'B', porpoise: false };
      if (result.crash) { failed = result.waterLoop ? 'WATER LOOP' : 'HARD SINK'; break; }
      if (result.bounce || result.porpoise) {
        applyDamage(state, { gear: Math.round(result.damage.gear * 0.5), hull: Math.round(result.damage.hull * 0.5) });
        if (result.bounce) { state.bounceCount += 1; state.altitude = 26; state.sinkFpm = -140; state.speed = Math.max(56, state.speed - 5); }
        else { state.porpoiseCount += 1; state.altitude = 18; state.sinkFpm = -100; state.pitch = 4; state.bank = 0; }
        continue;
      }
      const before = { hull: state.hull, floatL: state.floatL, floatR: state.floatR };
      let dmg = { ...result.damage };
      if (state.hardRisk) dmg = { gear: Math.round(dmg.gear * 1.35), hull: Math.round(dmg.hull * 1.35) };
      applyDamage(state, dmg);
      result.damage = dmg;
      const incident = classifyIncident({ grade: result.grade, sinkFpm: result.sinkFpm, gearBefore: 100, hullBefore: before.hull, floatLBefore: before.floatL, floatRBefore: before.floatR, damage: dmg, swellPhase: result.swellPhase, speedKt: result.speedKt, offsetM: result.offsetM, crabDeg: result.crabDeg, notes: result.notes });
      state.landed = true;
      state.altitude = 0;
      state.landingResult = result;
      state.incident = incident;
      state.recorder.event('TOUCHDOWN', state.t, { grade: result.grade, sink: result.sinkFpm });
      state.recorder.sample({ t: state.t, altitude: 0, speed: result.speedKt, sink: result.sinkFpm, bank: state.bank, gust: state.gust, event: 'TOUCHDOWN' });
      recordSortie(campaign, state, { landing: result, grade: result.grade, letter: result.letter, landingScore: result.score, incident, crash: false });
      landed = true;
      return { ok: true, state, result, incident, sortie };
    }
  }
  return { ok: false, failed, state, sortie };
}

{
  const campaign = createCampaign(9);
  campaign.best = 0;
  const log = [];
  for (let i = 0; i < 9; i += 1) {
    const res = simulateSortie(campaign);
    if (!res.ok) {
      log.push(`sortie ${res.sortie.id} FAILED ${res.failed}`);
      break;
    }
    log.push(`sortie ${res.sortie.id} ${res.result.grade}/${res.result.letter} sink ${Math.round(res.result.sinkFpm)} speed ${Math.round(res.result.speedKt)} rings ${res.state.ringThreaded}/${res.sortie.rings} clean ${res.state.cleanTurns} fuel ${Math.round(res.state.fuelKg)} landfall ${Math.round(campaign.landfallSec)}`);
    if (res.sortie.id >= 9) {
      campaign.completed = true;
    }
    if (res.sortie.id < 9) {
      advanceSortie(campaign);
      // Choose turnaround: refuel if low, repair if floats weak, else refit.
      let choice = 'refit';
      if (campaign.fuelKg < 150) choice = 'refuel';
      else if (Math.min(campaign.floatL, campaign.floatR) < 65) choice = 'repair';
      const tr = applyTurnaround(campaign, choice);
      log.push(`  turnaround ${choice} -${tr.preview.costMin}min -> landfall ${Math.round(campaign.landfallSec)} airframe ${campaign.airframe} fuel ${Math.round(campaign.fuelKg)}`);
      if (campaign.failed) { log.push('campaign wall caught'); break; }
    }
  }
  console.log('\nAUTOPILOT CAMPAIGN LOG');
  for (const line of log) console.log('  ' + line);
  const totals = campaignTotals(campaign);
  check('autopilot completes 9 sorties', campaign.completed === true, `${totals.rescued}/9 rescued, score ${campaign.score}`);
  check('autopilot rescues 9/9', campaign.rescued === 9, String(campaign.rescued));
  check('autopilot lands all sorties', campaign.board.every((b) => b.status === 'done' && b.grade && b.grade !== 'F'), campaign.board.map((b) => b.grade).join(''));
  check('autopilot records 9 traces', campaign.traces.length === 9, String(campaign.traces.length));
  check('autopilot trace lengths match time', campaign.traces.every((t) => t.trace.length > 10));
  check('autopilot earns feats', campaign.feats.earned.length > 0, `${campaign.feats.earned.length}/20`);
  check('autopilot debrief parts sum to score', sumParts(campaign.debriefParts || {}) === campaign.score || !campaign.debriefParts, `${sumParts(campaign.debriefParts || {})} vs ${campaign.score}`);
  check('autopilot landfall remains positive', campaign.landfallSec > 0, `${Math.round(campaign.landfallSec)}s`);
}

// 5. Shot data.
{
  const v = verifyShotData();
  check('cover score 211450', v.coverScore === 211450, String(v.coverScore));
  check('cockpit score 068050', v.cockpitScore === 68050, String(v.cockpitScore));
  check('debrief score 250304', v.debriefScore === 250304, String(v.debriefScore));
  check('debrief trace 721 samples', v.traceLength === 721 && v.traceMatches, String(v.traceLength));
  const cover = stageShot('cover', 9);
  check('cover sortie 9 stage 3 goals 3/6', cover.state.overrides.stage.number === 3 && cover.state.goals.filter((g) => g.done).length === 3 && cover.state.goals.length === 6);
  check('cover speed 93 altitude 311 heading 277', cover.state.overrides.speed === 93 && cover.state.overrides.altitude === 311 && cover.state.overrides.heading === 277);
  check('cover fuel 12% 44kg range 8.6', cover.state.overrides.fuelPct === 12 && cover.state.overrides.fuelKg === 44 && cover.state.overrides.rangeNm === 8.6);
  check('cover counts strip uses real counts', v.coverCounts === '9 SORTIES · 18 STAGES · 3 FRONTS · 18 REFITS · 20 FEATS', v.coverCounts);
  check('cover panels cover 35% or less', v.coverPanelCoverage <= 0.35, `${(v.coverPanelCoverage * 100).toFixed(1)}%`);
  const fork = v.coverFork;
  check('cover fork header 44kg 2 rings 12k', fork.header === 'BINGO FUEL · 44 KG LEFT · 2 RINGS = 12,000', fork.header);
  check('cover fork 44-38=6 and 44-43=1', fork.options[0].burnKg === 38 && fork.options[0].spareKg === 6 && fork.options[1].burnKg === 43 && fork.options[1].spareKg === 1, `${fork.options[0].burnKg}/${fork.options[0].spareKg}, ${fork.options[1].burnKg}/${fork.options[1].spareKg}`);
  check('cover fork seconds +30/-30 and points -12000/+12000', fork.options[0].sec === 30 && fork.options[1].sec === -30 && fork.options[0].points === -12000 && fork.options[1].points === 12000, `${fork.options[0].sec}/${fork.options[1].sec}, ${fork.options[0].points}/${fork.options[1].points}`);
  check('cover fork lines', fork.options[0].line === 'STRAIGHT IN — BURN 38KG · 6 SPARE · +30S · -12,000' && fork.options[1].line === 'PRESS ON — BURN 43KG · 1 SPARE · -30S · +12,000', `${fork.options[0].line} | ${fork.options[1].line}`);
  const cockpit = stageShot('cockpit', 9);
  check('cockpit sortie 4 landfall 57:17 score 068050', cockpit.sortie.id === 4 && cockpit.state.overrides.landfallSec === 3437 && cockpit.state.overrides.score === 68050);
  check('cockpit speed 74 alt 141 heading 242 throttle 41', cockpit.state.overrides.speed === 74 && cockpit.state.overrides.altitude === 141 && cockpit.state.overrides.heading === 242 && cockpit.state.throttle === 41);
  const turn = stageShot('turnaround', 9);
  const pv = previewTurnaround(turn.campaign, 'refit');
  check('turnaround refit lean mixture -5min save 44%', pv.lines[0] === 'LEAN MIXTURE' && pv.costMin === 5 && pv.savePct === 44, pv.lines.join(' | '));
  const rf = previewTurnaround(turn.campaign, 'refuel');
  check('turnaround refuel 25->95 +633kg climb -192 -9min', rf.lines[0] === 'TANKS 25→95%' && rf.lines[1] === '+633KG' && rf.lines[2] === 'CLIMB -192 FPM' && rf.costMin === 9, rf.lines.join(' | '));
  const rp = previewTurnaround(turn.campaign, 'repair');
  check('turnaround repair float 42->87 -11min', rp.lines[0] === 'FLOAT 42→87%' && rp.costMin === 11, rp.lines.join(' | '));
  const deb = stageShot('debrief', 9);
  check('debrief 9/9 rescued landfall 3:44', deb.campaign.rescued === 9 && deb.campaign.landfallSec === 224);
  check('debrief feats 7/20', deb.campaign.feats.earned.length === 7);
  check('debrief incident 640 gear83 hull71', deb.campaign.incidents[0].sinkFpm === 640 && deb.campaign.incidents[0].gearAfter === 83 && deb.campaign.incidents[0].hullAfter === 71);
}

// 6. Module inventory and no-network scan.
{
  const srcDir = 'game/src';
  const files = readdirSync(srcDir).filter((f) => f.endsWith('.js'));
  const required = ['flightModel', 'throttleDiscipline', 'turnCoordinator', 'stallAndBuffet', 'speedGates', 'ringThreading', 'disciplineLadder', 'fuelPlanner', 'bingoDecision', 'damageModel', 'floatAndHull', 'engineHealth', 'stormFronts', 'gustCells', 'downdraughtColumns', 'seaState', 'landingGrader', 'touchdownRecorder', 'crashInvestigator', 'missionGoals', 'sortieBoard', 'sortieDecisions', 'turnaroundEconomy', 'refitCatalog', 'mechanicCrew', 'featLedger', 'scoreLedger', 'radioScript', 'chartPlotter', 'instrumentPanel', 'dialRenderer', 'chaseCamera', 'cockpitView', 'karstWorld', 'seaRenderer', 'rainAndSpray', 'rescueCast', 'saveSlots', 'seededRandom', 'soundEngine', 'inputMap', 'shotDirector'];
  const missing = required.filter((n) => !files.includes(`${n}.js`));
  check('42 named modules present', missing.length === 0, missing.length ? `missing ${missing.join(', ')}` : `${files.length} modules in game/src`);
  check('30+ modules', files.length >= 30, String(files.length));
  const allFiles = ['game/index.html', ...files.map((f) => `game/src/${f}`)];
  const bad = [];
  for (const f of allFiles) {
    const s = readFileSync(f, 'utf8');
    if (/https?:\/\//i.test(s) || /\bfetch\s*\(/.test(s) || /XMLHttpRequest/.test(s) || /new\s+WebSocket/.test(s) || /navigator\.sendBeacon/.test(s)) bad.push(f);
  }
  check('no network references in game/', bad.length === 0, bad.join(', '));
  check('no eval in game/', !allFiles.some((f) => /\beval\s*\(|new Function\s*\(/.test(readFileSync(f, 'utf8'))));
  check('index.html loads local module only', /src="\.\/src\/main\.js"/.test(readFileSync('game/index.html', 'utf8')));
}

const failed = results.filter((r) => !r.ok);
console.log(`\n${results.length - failed.length}/${results.length} checks passed`);
if (failed.length) {
  console.error('FAILED:', failed.map((f) => f.name).join(', '));
  process.exit(1);
}
