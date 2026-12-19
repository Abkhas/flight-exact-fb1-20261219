// Core flight model. Controls answer every airspeed: low speed softens roll, pitch and turn;
// stall buffet and overspeed shake come from stallAndBuffet; rings and the ladder are stepped here.
import { TUNING } from './config.js';
import { burnFuel } from './fuelPlanner.js';
import { updateThrottle } from './throttleDiscipline.js';
import { createTurnState, updateTurn } from './turnCoordinator.js';
import { controlAuthority, updateStall } from './stallAndBuffet.js';
import { createLadder, extendLadder, breakLadder } from './disciplineLadder.js';
import { gateForSortie, inGate } from './speedGates.js';
import { createRings, updateRings } from './ringThreading.js';
import { createRecorder } from './touchdownRecorder.js';

const INITIAL_HEADINGS = { 1: 300, 2: 292, 3: 286, 4: 242, 5: 282, 6: 290, 7: 302, 8: 310, 9: 277 };

export function routeTotalFor(sortie) {
  if (sortie.id === 9) return 2.6;
  return Number((0.9 + sortie.rings * 0.11).toFixed(2));
}

export function createFlightState(sortie, options = {}) {
  const routeTotalNm = options.routeTotalNm ?? routeTotalFor(sortie);
  const state = {
    sortieId: sortie.id,
    sortieName: sortie.name,
    t: 0,
    timeSec: 0,
    routeNm: 0,
    routeTotalNm,
    speed: options.speed ?? 88,
    altitude: options.altitude ?? 260,
    sinkFpm: 0,
    pitch: 0,
    bank: 0,
    heading: options.heading ?? INITIAL_HEADINGS[sortie.id] ?? 277,
    throttle: options.throttle ?? 55,
    throttleRate: 0,
    throttleDiscipline: 100,
    gearDown: false,
    flapsDown: false,
    brakes: false,
    fuelKg: options.fuelKg ?? TUNING.initialFuelKg,
    tankKg: options.tankKg ?? TUNING.fullTankKg,
    fuelUsed: 0,
    airframe: options.airframe ?? 100,
    hull: options.hull ?? 100,
    floatL: options.floatL ?? 100,
    floatR: options.floatR ?? 100,
    engineL: options.engineL ?? 100,
    engineR: options.engineR ?? 100,
    engineTemp: 62,
    stall: false,
    overspeed: false,
    buffet: 0,
    overspeedShake: 0,
    shake: 0,
    gust: 0,
    downdraught: 0,
    xwind: 0,
    headwind: 0,
    laneOffsetM: 0,
    upgrades: options.upgrades ? { ...options.upgrades } : {},
    rings: [],
    ringIndex: 0,
    ringThreaded: 0,
    ringMissed: 0,
    ringStreak: 0,
    ringsDropped: 0,
    lastRingResult: null,
    cleanTurns: 0,
    sloppyTurns: 0,
    speedHoldSec: 0,
    _speedHoldLadder: 0,
    stormEyeSeen: false,
    ladder: createLadder(),
    turn: createTurnState(),
    goals: [],
    scoreParts: { banked: 0, rings: 0 },
    recorder: createRecorder(TUNING.recorderHz),
    flareCount: TUNING.maxFlare + (options.upgrades?.flare || 0),
    flareDropped: 0,
    flareTimer: 0,
    decision: null,
    decisionLog: [],
    view: 'chase',
    chartOpen: false,
    paused: false,
    landed: false,
    crashed: false,
    crashReason: '',
    bounceCount: 0,
    porpoiseCount: 0,
    goArounds: 0,
    hardRisk: false,
    landingResult: null,
    incident: null,
    stageIndex: 0,
    radio: { text: '', t: -99 },
    staged: false,
  };
  state.rings = createRings(sortie, routeTotalNm);
  return state;
}

export function toggleGear(state) {
  if (state.landed || state.crashed) return state.gearDown;
  state.gearDown = !state.gearDown;
  return state.gearDown;
}

export function toggleFlaps(state) {
  if (state.landed || state.crashed) return state.flapsDown;
  state.flapsDown = !state.flapsDown;
  return state.flapsDown;
}

export function dropFlare(state) {
  if (state.flareCount <= 0 || state.landed || state.crashed) return false;
  state.flareCount -= 1;
  state.flareDropped += 1;
  state.flareTimer = 6.5;
  return true;
}

export function stepFlight(state, controls, dt, env = {}) {
  const events = [];
  if (state.landed || state.crashed) return { events };
  const sortie = env.sortie;
  const upgrades = state.upgrades || {};
  state.t += dt;
  state.timeSec += dt;

  const authority = controlAuthority(state);

  // Roll and bank.
  const rollAxis = Math.max(-1, Math.min(1, controls.rollAxis || 0));
  const targetBank = rollAxis * 36;
  const bankRate = rollAxis !== 0 ? 58 : 34;
  const bankDelta = targetBank - state.bank;
  const maxBankStep = bankRate * authority * dt;
  state.bank += Math.max(-maxBankStep, Math.min(maxBankStep, bankDelta));
  state.bank = Math.max(-42, Math.min(42, state.bank));

  // Heading follows bank.
  const turnRate = state.bank * 0.55 * authority;
  state.heading = (state.heading + turnRate * dt + 360) % 360;

  // Pitch.
  const pitchAxis = Math.max(-1, Math.min(1, controls.pitchAxis || 0));
  const targetPitch = pitchAxis * 12;
  const pitchRate = pitchAxis !== 0 ? 16 : 9;
  const pitchDelta = targetPitch - state.pitch;
  const maxPitchStep = pitchRate * authority * dt;
  state.pitch += Math.max(-maxPitchStep, Math.min(maxPitchStep, pitchDelta));
  state.pitch = Math.max(-14, Math.min(14, state.pitch));

  // Throttle.
  updateThrottle(state, Math.max(-1, Math.min(1, controls.throttleAxis || 0)), dt);
  state.brakes = Boolean(controls.brakes);

  // Wind components relative to heading.
  if (sortie) {
    const rel = ((state.heading - sortie.windDir) * Math.PI) / 180;
    state.headwind = sortie.windKt * Math.cos(rel);
    state.xwind = Math.abs(sortie.windKt * Math.sin(rel));
  }

  const gust = env.gust ?? 0;
  const downdraught = env.downdraught ?? 0;
  state.gust = gust;
  state.downdraught = downdraught;

  // Speed target from throttle, configuration, wind and pitch.
  const engineBonus = (upgrades.engine || 0) * 0.12;
  let targetSpeed = 55 + state.throttle * 0.85 + engineBonus;
  if (state.gearDown) targetSpeed -= 6;
  if (state.flapsDown) targetSpeed -= 8;
  if (state.brakes) targetSpeed -= 18;
  targetSpeed -= state.headwind * 0.25;
  targetSpeed -= state.pitch * 1.1;
  if (state.stall) targetSpeed = Math.min(targetSpeed, 42);
  const speedRate = 16 * Math.max(0.45, authority);
  const speedDelta = targetSpeed - state.speed;
  state.speed += Math.max(-speedRate * dt, Math.min(speedRate * dt, speedDelta));
  state.speed = Math.max(28, Math.min(155, state.speed));

  // Climb and sink.
  const weightPenalty = Math.max(0, state.fuelKg - 222) * 0.303;
  let climbFpm = state.pitch * 55 + (state.speed - 80) * 2.2 - downdraught - weightPenalty;
  if (state.gearDown) climbFpm -= 10;
  if (state.flapsDown) climbFpm -= 16;
  if (state.brakes) climbFpm -= 20;
  if (state.stall) climbFpm -= 220;
  climbFpm += Math.sin(state.t * 1.9 + state.sortieId) * gust * 0.55;
  const targetSink = -climbFpm;
  state.sinkFpm += (targetSink - state.sinkFpm) * Math.min(1, dt * 2.8);
  state.altitude -= (state.sinkFpm / 60) * dt;
  if (state.altitude < 0) state.altitude = 0;

  // Ground track and lateral lane offset.
  state.routeNm = Math.min(state.routeTotalNm, state.routeNm + (state.speed * dt) / 3600);
  state.laneOffsetM += (state.bank * 0.004 + Math.sin(state.t * 0.31 + state.sortieId) * 0.008) * dt;
  if (Math.abs(state.bank) < 4) state.laneOffsetM *= Math.max(0, 1 - 0.25 * dt);
  state.laneOffsetM = Math.max(-6, Math.min(6, state.laneOffsetM));

  // Fuel and engine temperature.
  burnFuel(state, dt, upgrades);
  const tempTarget = 52 + state.throttle * 0.56 - state.speed * 0.1;
  state.engineTemp += (tempTarget - state.engineTemp) * Math.min(1, dt * 0.55);
  state.engineTemp = Math.max(38, Math.min(132, state.engineTemp));
  if (state.engineTemp > 108) {
    const heat = (state.engineTemp - 108) * 0.06 * dt;
    state.engineR = Math.max(0, state.engineR - heat);
    state.engineL = Math.max(0, state.engineL - heat * 0.6);
  }
  if (state.flareTimer > 0) state.flareTimer = Math.max(0, state.flareTimer - dt);

  // Stall, overspeed, buffet.
  const stallEvents = updateStall(state, dt, upgrades);
  for (const e of stallEvents) events.push(e);

  // Turn coordinator and ladder.
  const gate = gateForSortie(state.sortieId, upgrades).ring;
  const turnEvents = updateTurn(state, dt, gate);
  for (const e of turnEvents) {
    events.push(e);
    if (e.type === 'cleanTurn') {
      extendLadder(state, 2);
    } else if (e.type === 'sloppyTurn') {
      breakLadder(state);
    }
  }

  // On-speed hold extends the ladder every four seconds.
  if (inGate(state.speed, gate) && state.altitude > 20 && !state.stall) {
    state.speedHoldSec += dt;
    state._speedHoldLadder += dt;
    while (state._speedHoldLadder >= 4) {
      state._speedHoldLadder -= 4;
      extendLadder(state, 1);
      events.push({ type: 'speedHold' });
    }
  } else {
    state._speedHoldLadder = Math.max(0, state._speedHoldLadder - dt * 0.5);
  }

  // Rings.
  const ringEvents = updateRings(state, dt);
  for (const e of ringEvents) {
    events.push(e);
    if (e.type === 'ringThreaded') extendLadder(state, 1);
  }

  // Ladder flash decay.
  if (state.ladder.flash > 0) state.ladder.flash = Math.max(0, state.ladder.flash - dt * 1.5);
  if (state.ladder.broke > 0) state.ladder.broke = Math.max(0, state.ladder.broke - dt * 0.8);

  return { events };
}

export function applyGoAround(state) {
  state.fuelKg = Math.max(0, state.fuelKg - TUNING.goAroundFuelKg);
  state.altitude = Math.max(state.altitude, 340);
  state.speed = 82;
  state.pitch = 0;
  state.bank = 0;
  state.sinkFpm = -120;
  state.hardRisk = false;
  state.goArounds = (state.goArounds || 0) + 1;
  state.laneOffsetM = 0;
  return state;
}

export function applyContinueHardRisk(state) {
  state.hardRisk = true;
  return state;
}

export function landingMetrics(state, seaPhase) {
  const floatSymmetry = Math.max(0, Math.min(100, 100 - Math.abs(state.floatL - state.floatR)));
  const offsetM = Math.abs(state.laneOffsetM + state.bank * 0.05);
  const crabDeg = Math.abs(state.xwind * 0.25 + state.bank * 0.12);
  return {
    sinkFpm: Math.abs(state.sinkFpm),
    speedKt: state.speed,
    offsetM,
    crabDeg,
    bankDeg: Math.abs(state.bank),
    floatSymmetry,
    swellPhase: seaPhase?.label || 'MID',
    gearDown: state.gearDown,
    flapsDown: state.flapsDown,
    gate: gateForSortie(state.sortieId, state.upgrades).landing,
  };
}
