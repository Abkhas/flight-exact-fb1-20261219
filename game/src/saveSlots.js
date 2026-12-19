// Local storage only. No network. Best score, seed and a small campaign snapshot.
const BEST_KEY = 'squallline.best';
const SEED_KEY = 'squallline.seed';
const SAVE_KEY = 'squallline.save';

function storage() {
  try {
    if (typeof window !== 'undefined' && window.localStorage) return window.localStorage;
  } catch {
    // private mode or file:// storage off
  }
  return null;
}

export function readBest() {
  const s = storage();
  if (!s) return 0;
  try {
    return Number.parseInt(s.getItem(BEST_KEY) || '0', 10) || 0;
  } catch {
    return 0;
  }
}

export function writeBest(value) {
  const s = storage();
  if (!s) return;
  try {
    s.setItem(BEST_KEY, String(Math.max(0, Math.round(value))));
  } catch {
    // ignore
  }
}

export function readSeed(fallback = 9) {
  const s = storage();
  if (!s) return fallback;
  try {
    const v = Number.parseInt(s.getItem(SEED_KEY) || '', 10);
    return Number.isInteger(v) ? v : fallback;
  } catch {
    return fallback;
  }
}

export function writeSeed(seed) {
  const s = storage();
  if (!s) return;
  try {
    s.setItem(SEED_KEY, String(seed));
  } catch {
    // ignore
  }
}

export function writeSave(obj) {
  const s = storage();
  if (!s) return;
  try {
    s.setItem(SAVE_KEY, JSON.stringify(obj));
  } catch {
    // ignore
  }
}

export function readSave() {
  const s = storage();
  if (!s) return null;
  try {
    const raw = s.getItem(SAVE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function clearSave() {
  const s = storage();
  if (!s) return;
  try {
    s.removeItem(SAVE_KEY);
  } catch {
    // ignore
  }
}
