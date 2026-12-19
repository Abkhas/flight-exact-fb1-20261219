// Storm front model: phase, gust, wall distance and the landfall clock.
import { FRONTS, frontForSortie } from './sorties.js';
import { TUNING } from './config.js';

export function frontInfo(sortie, landfallSec) {
  const front = frontForSortie(sortie);
  const phase = sortie.phase;
  const wallNm = Math.max(0.1, (landfallSec / 60) * TUNING.landfallWallNmPerMin);
  return {
    id: front.id,
    name: front.name,
    phase,
    gust: sortie.gust,
    windDir: sortie.windDir,
    windKt: sortie.windKt,
    wallNm: Number(wallNm.toFixed(1)),
    tint: front.tint,
    lightning: front.lightning,
  };
}

export function wallForClock(landfallSec) {
  return Math.max(0.0, (landfallSec / 60) * TUNING.landfallWallNmPerMin);
}

export function formatClock(sec) {
  const s = Math.max(0, Math.floor(sec));
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${m}:${String(r).padStart(2, '0')}`;
}

export function formatClockLong(sec) {
  const s = Math.max(0, Math.floor(sec));
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}`;
}

export function wallCaught(landfallSec, wallNm) {
  return landfallSec <= 0 || wallNm <= 0.15;
}

export function frontList() {
  return FRONTS;
}
