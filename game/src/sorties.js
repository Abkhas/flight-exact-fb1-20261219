// Campaign data: 9 sorties, 18 stages, 3 storm fronts, 18 refits and 20 feats are all counted from
// these arrays. Every sortie ends on a graded water landing; sortie 9 is the final approach.
export const FRONTS = [
  { id: 'outer', name: 'OUTER BAND', tint: '#f0a63a', wall: '#34465c', lightning: 0.35 },
  { id: 'gust', name: 'GUST FRONT', tint: '#ff8a3d', wall: '#24334a', lightning: 0.65 },
  { id: 'bell', name: 'NINTH BELL', tint: '#f0654b', wall: '#111f33', lightning: 1.0 },
];

export const SORTIES = [
  {
    id: 1,
    name: 'CHECK RIDE',
    short: 'CHECK RIDE',
    front: 'OUTER BAND',
    phase: '1/3',
    gust: 12,
    windDir: 300,
    windKt: 9,
    lane: 12,
    rings: 2,
    rescued: 1,
    rescueLabel: 'DOCK CREW',
    swell: { height: 0.6, period: 6.0, dir: 250 },
    wallStart: 34.0,
    seed: 101,
    story: 'Linh, take Hai Au 07 up. Thread two rings and set her down gentle.',
    stages: [
      { name: 'CHECK RIDE', ringStart: 0, ringEnd: 2, chart: 1.2 },
    ],
    goals: [
      { id: 'rings', label: 'THREAD 2 RINGS', type: 'rings', target: 2 },
      { id: 'land', label: 'WATER LANDING', type: 'landing', target: 1 },
    ],
  },
  {
    id: 2,
    name: 'THE NARROWS',
    short: 'THE NARROWS',
    front: 'OUTER BAND',
    phase: '1/3',
    gust: 14,
    windDir: 305,
    windKt: 10,
    lane: 18,
    rings: 4,
    rescued: 1,
    rescueLabel: 'FERRY FAMILY',
    swell: { height: 0.8, period: 6.5, dir: 260 },
    wallStart: 28.0,
    seed: 202,
    story: 'Karst on both sides. Keep the speed gate and clear the junk lane.',
    stages: [
      { name: 'THE NARROWS', ringStart: 0, ringEnd: 2, chart: 1.6 },
      { name: 'FINAL APPROACH', ringStart: 2, ringEnd: 4, chart: 0.8 },
    ],
    goals: [
      { id: 'rings', label: 'THREAD 3 RINGS', type: 'rings', target: 3 },
      { id: 'clean', label: 'CLEAN TURN x2', type: 'cleanTurn', target: 2 },
      { id: 'speed', label: 'HOLD ON-SPEED 8S', type: 'speedHold', target: 8 },
      { id: 'land', label: 'WATER LANDING', type: 'landing', target: 1 },
    ],
  },
  {
    id: 3,
    name: 'STORM WARNING',
    short: 'STORM WARNING',
    front: 'OUTER BAND',
    phase: '2/3',
    gust: 15,
    windDir: 302,
    windKt: 11,
    lane: 21,
    rings: 4,
    rescued: 1,
    rescueLabel: 'FISHING CREW',
    swell: { height: 1.0, period: 7.0, dir: 240 },
    wallStart: 22.0,
    seed: 303,
    story: 'Outer band is building. The first gust front is on the chart.',
    stages: [
      { name: 'STORM WARNING', ringStart: 0, ringEnd: 2, chart: 1.5 },
      { name: 'FINAL APPROACH', ringStart: 2, ringEnd: 4, chart: 0.7 },
    ],
    goals: [
      { id: 'rings', label: 'THREAD 3 RINGS', type: 'rings', target: 3 },
      { id: 'clean', label: 'CLEAN TURN x2', type: 'cleanTurn', target: 2 },
      { id: 'speed', label: 'HOLD ON-SPEED 8S', type: 'speedHold', target: 8 },
      { id: 'land', label: 'WATER LANDING', type: 'landing', target: 1 },
    ],
  },
  {
    id: 4,
    name: 'MEDEVAC AT CUA VAN',
    short: 'MEDEVAC',
    front: 'OUTER BAND',
    phase: '2/3',
    gust: 17,
    windDir: 310,
    windKt: 12,
    lane: 24,
    rings: 4,
    rescued: 1,
    rescueLabel: 'MEDEVAC',
    swell: { height: 1.8, period: 7.0, dir: 276 },
    wallStart: 16.0,
    seed: 404,
    story: 'A fisherman is down at Cua Van. Get in, get him out before the swell builds.',
    stages: [
      { name: 'MEDEVAC RUN', ringStart: 0, ringEnd: 2, chart: 1.4 },
      { name: 'FINAL APPROACH', ringStart: 2, ringEnd: 4, chart: 0.3 },
    ],
    goals: [
      { id: 'clean', label: 'CLEAN TURN x2', type: 'cleanTurn', target: 2 },
      { id: 'land', label: 'WATER LANDING', type: 'landing', target: 1 },
    ],
  },
  {
    id: 5,
    name: 'LOST JUNK',
    short: 'LOST JUNK',
    front: 'GUST FRONT',
    phase: '1/3',
    gust: 21,
    windDir: 315,
    windKt: 14,
    lane: 27,
    rings: 4,
    rescued: 1,
    rescueLabel: 'JUNK CREW',
    swell: { height: 2.2, period: 8.0, dir: 280 },
    wallStart: 13.0,
    seed: 505,
    story: 'A junk lost its engine in the gust front. Find her lanterns.',
    stages: [
      { name: 'LOST JUNK', ringStart: 0, ringEnd: 2, chart: 1.5 },
      { name: 'FINAL APPROACH', ringStart: 2, ringEnd: 4, chart: 0.7 },
    ],
    goals: [
      { id: 'rings', label: 'THREAD 3 RINGS', type: 'rings', target: 3 },
      { id: 'clean', label: 'CLEAN TURN x2', type: 'cleanTurn', target: 2 },
      { id: 'speed', label: 'HOLD ON-SPEED 8S', type: 'speedHold', target: 8 },
      { id: 'land', label: 'WATER LANDING', type: 'landing', target: 1 },
    ],
  },
  {
    id: 6,
    name: 'SUPPLY RUN',
    short: 'SUPPLY RUN',
    front: 'GUST FRONT',
    phase: '2/3',
    gust: 24,
    windDir: 318,
    windKt: 16,
    lane: 30,
    rings: 4,
    rescued: 1,
    rescueLabel: 'VILLAGERS',
    swell: { height: 2.5, period: 8.0, dir: 270 },
    wallStart: 10.0,
    seed: 606,
    story: 'Crates of rice and batteries for the floating village.',
    stages: [
      { name: 'SUPPLY RUN', ringStart: 0, ringEnd: 2, chart: 1.5 },
      { name: 'FINAL APPROACH', ringStart: 2, ringEnd: 4, chart: 0.7 },
    ],
    goals: [
      { id: 'rings', label: 'THREAD 3 RINGS', type: 'rings', target: 3 },
      { id: 'clean', label: 'CLEAN TURN x2', type: 'cleanTurn', target: 2 },
      { id: 'speed', label: 'HOLD ON-SPEED 8S', type: 'speedHold', target: 8 },
      { id: 'land', label: 'WATER LANDING', type: 'landing', target: 1 },
    ],
  },
  {
    id: 7,
    name: 'LIGHTHOUSE KEEPER',
    short: 'LIGHTHOUSE',
    front: 'GUST FRONT',
    phase: '3/3',
    gust: 27,
    windDir: 320,
    windKt: 18,
    lane: 33,
    rings: 4,
    rescued: 1,
    rescueLabel: 'KEEPER',
    swell: { height: 2.8, period: 9.0, dir: 300 },
    wallStart: 7.5,
    seed: 707,
    story: 'The keeper at Hon Dau is out of medicine and the beam is failing.',
    stages: [
      { name: 'LIGHTHOUSE RUN', ringStart: 0, ringEnd: 2, chart: 1.5 },
      { name: 'FINAL APPROACH', ringStart: 2, ringEnd: 4, chart: 0.7 },
    ],
    goals: [
      { id: 'rings', label: 'THREAD 3 RINGS', type: 'rings', target: 3 },
      { id: 'clean', label: 'CLEAN TURN x2', type: 'cleanTurn', target: 2 },
      { id: 'speed', label: 'HOLD ON-SPEED 8S', type: 'speedHold', target: 8 },
      { id: 'land', label: 'WATER LANDING', type: 'landing', target: 1 },
    ],
  },
  {
    id: 8,
    name: "HEAVEN'S GATE",
    short: "HEAVEN'S GATE",
    front: 'NINTH BELL',
    phase: '1/3',
    gust: 29,
    windDir: 325,
    windKt: 19,
    lane: 36,
    rings: 4,
    rescued: 1,
    rescueLabel: 'PILOT',
    swell: { height: 3.2, period: 9.0, dir: 310 },
    wallStart: 5.2,
    seed: 808,
    story: "The narrow gate between the karsts. The ninth bell front is already on the horizon.",
    stages: [
      { name: "HEAVEN'S GATE", ringStart: 0, ringEnd: 2, chart: 1.4 },
      { name: 'FINAL APPROACH', ringStart: 2, ringEnd: 4, chart: 0.6 },
    ],
    goals: [
      { id: 'rings', label: 'THREAD 3 RINGS', type: 'rings', target: 3 },
      { id: 'clean', label: 'CLEAN TURN x2', type: 'cleanTurn', target: 2 },
      { id: 'speed', label: 'HOLD ON-SPEED 8S', type: 'speedHold', target: 8 },
      { id: 'land', label: 'WATER LANDING', type: 'landing', target: 1 },
    ],
  },
  {
    id: 9,
    name: 'LAST LIGHT',
    short: 'LAST LIGHT',
    front: 'NINTH BELL',
    phase: '3/3',
    gust: 32,
    windDir: 310,
    windKt: 19,
    lane: 27,
    rings: 12,
    rescued: 1,
    rescueLabel: 'EVERYONE',
    swell: { height: 3.6, period: 10.0, dir: 310 },
    wallStart: 2.8,
    seed: 909,
    story: 'Everyone still out there. One last run before the wall closes the bay.',
    stages: [
      { name: 'OUTER SWELL', ringStart: 0, ringEnd: 4, chart: 2.3 },
      { name: 'THE NARROWS', ringStart: 4, ringEnd: 8, chart: 1.4 },
      { name: 'FINAL APPROACH', ringStart: 8, ringEnd: 12, chart: 0.7 },
    ],
    goals: [
      { id: 'rings4', label: 'THREAD 4 RINGS', type: 'rings', target: 4 },
      { id: 'clean2', label: 'CLEAN TURN x2', type: 'cleanTurn', target: 2 },
      { id: 'speed12', label: 'HOLD ON-SPEED 12S', type: 'speedHold', target: 12 },
      { id: 'rings8', label: 'THREAD 8 RINGS', type: 'rings', target: 8 },
      { id: 'eye', label: 'STORM EYE', type: 'stormEye', target: 1 },
      { id: 'land', label: 'WATER LANDING', type: 'landing', target: 1 },
    ],
  },
];

export const FRONT_PHASE_ORDER = ['OUTER BAND', 'GUST FRONT', 'NINTH BELL'];

export function sortieById(id) {
  return SORTIES.find((s) => s.id === Number(id)) || SORTIES[0];
}

export function totalStages() {
  return SORTIES.reduce((n, s) => n + s.stages.length, 0);
}

export function totalRings() {
  return SORTIES.reduce((n, s) => n + s.rings, 0);
}

export function totalRescued() {
  return SORTIES.reduce((n, s) => n + s.rescued, 0);
}

export function frontForSortie(sortie) {
  return FRONTS.find((f) => f.name === sortie.front) || FRONTS[0];
}

export const STORM_EYES = [
  { id: 'eye1', name: 'CUA VAN', lane: 24 },
  { id: 'eye2', name: 'HON DAU', lane: 33 },
  { id: 'eye3', name: 'HEAVEN GATE', lane: 36 },
  { id: 'eye4', name: 'THE NARROWS', lane: 18 },
  { id: 'eye5', name: 'LAST LIGHT', lane: 27 },
  { id: 'eye6', name: 'NINTH EYE', lane: 27 },
];
