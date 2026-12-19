// Global tuning, palette and layout for NINTH BELL AIRLIFT. Logical playfield is 1280x800 (16:10).
export const VIEW = { width: 1280, height: 800 };
export const STEP = 1 / 60;
export const TOPBAR_H = 50;
export const FRONTBAR_H = 32;
export const WORLD_Y = TOPBAR_H + FRONTBAR_H;
export const WORLD_H = 518;
export const BOTTOM_Y = 600;
export const BOTTOM_H = 200;

export const COLORS = {
  navy: '#071722',
  navy2: '#0b2231',
  navy3: '#123447',
  storm: '#152536',
  storm2: '#24334a',
  teal: '#0e6f78',
  teal2: '#14919b',
  teal3: '#31c0b8',
  seaDeep: '#0a4f60',
  amber: '#ffb347',
  amber2: '#ffd27a',
  orange: '#ff8a3d',
  red: '#d9482f',
  red2: '#f0654b',
  cream: '#f4e6c8',
  cream2: '#fbf3df',
  paper: '#f8eed7',
  ink: '#10222e',
  ink2: '#29404d',
  muted: '#9fb6bf',
  brass: '#b98a3e',
  brass2: '#e0b25c',
  brassDark: '#6e4d22',
  green: '#7bd88f',
  green2: '#2e9e6b',
  cyan: '#65e0e6',
  white: '#fff8e8',
  black: '#050c12',
  purple: '#4b3b63',
};

export const FONTS = {
  display: 'Impact, "Arial Black", "Bahnschrift Condensed", sans-serif',
  sans: '"Trebuchet MS", "Segoe UI", sans-serif',
  mono: 'Consolas, "Courier New", monospace',
  serif: 'Georgia, "Times New Roman", serif',
};

export const TUNING = {
  startLandfallSec: 3600,
  initialFuelKg: 222,
  fullTankKg: 900,
  initialAirframe: 100,
  initialFloatL: 100,
  initialFloatR: 100,
  initialEngineR: 100,
  initialEngineL: 100,
  stallSpeed: 58,
  overspeed: 108,
  ringBonus: 6000,
  cleanTurnBonus: 1000,
  rescueBonus: 9000,
  featBonus: 2500,
  stormEyeBonus: 1500,
  ladderBonusPerStep: 2000,
  fuelBonusPerKg: 100,
  goAroundFuelKg: 25,
  goAroundSec: 90,
  bingoSaveKg: 45,
  bingoSpareKg: 99,
  landfallWallNmPerMin: 0.6,
  recorderHz: 10,
  stormClockRate: 0.7,
  maxFlare: 3,
};

export const KEYS = [
  ['W/S', 'PITCH'],
  ['A/D', 'ROLL'],
  ['R/F', 'THROTTLE'],
  ['SPACE', 'FLARE / ACTION'],
  ['1/2', 'DECIDE'],
  ['1/2/3', 'PICK'],
  ['C', 'VIEW'],
  ['G', 'GEAR'],
  ['L', 'FLAPS'],
  ['B', 'BRAKES'],
  ['M', 'CHART'],
  ['P', 'PAUSE'],
  ['ENTER', 'CONFIRM'],
  ['R', 'RETRY'],
  ['S', 'SEED'],
  ['ESC', 'HANGAR'],
];
