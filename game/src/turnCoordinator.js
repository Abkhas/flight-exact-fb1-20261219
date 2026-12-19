// Tracks turns: a clean turn holds 20-30 degrees of bank, on speed, for at least half a second.
// Sloppy turns (over-banking, stall-speed banks, or reversing mid-turn) break the ladder.
export function createTurnState() {
  return {
    active: false,
    dir: 0,
    cleanTime: 0,
    sloppy: false,
    bankSum: 0,
    samples: 0,
    peakBank: 0,
    lastCleanBank: 25,
  };
}

export function updateTurn(state, dt, gate) {
  const turn = state.turn || (state.turn = createTurnState());
  const bank = state.bank;
  const absBank = Math.abs(bank);
  const dir = Math.sign(bank);
  const events = [];
  const inGate = state.speed >= gate.min && state.speed <= gate.max;

  if (absBank < 8) {
    if (turn.active) {
      const avgBank = turn.samples > 0 ? turn.bankSum / turn.samples : absBank;
      if (!turn.sloppy && turn.cleanTime >= 0.45 && inGate) {
        state.cleanTurns = (state.cleanTurns || 0) + 1;
        turn.lastCleanBank = Math.round(avgBank);
        events.push({ type: 'cleanTurn', bank: Math.round(avgBank) });
      } else {
        state.sloppyTurns = (state.sloppyTurns || 0) + 1;
        events.push({ type: 'sloppyTurn', bank: Math.round(avgBank) });
      }
      turn.active = false;
      turn.cleanTime = 0;
      turn.sloppy = false;
      turn.bankSum = 0;
      turn.samples = 0;
      turn.peakBank = 0;
      turn.dir = 0;
    }
    return events;
  }

  if (!turn.active) {
    turn.active = true;
    turn.dir = dir;
    turn.cleanTime = 0;
    turn.sloppy = false;
    turn.bankSum = 0;
    turn.samples = 0;
    turn.peakBank = 0;
  }

  if (dir !== turn.dir) {
    turn.sloppy = true;
  }
  turn.dir = dir;
  turn.peakBank = Math.max(turn.peakBank, absBank);
  turn.bankSum += absBank;
  turn.samples += 1;

  if (absBank >= 20 && absBank <= 30 && inGate) {
    turn.cleanTime += dt;
  } else if (absBank > 34 || !inGate) {
    turn.sloppy = true;
  }
  return events;
}

export function turnStatus(state) {
  const turn = state.turn || createTurnState();
  return {
    active: turn.active,
    clean: turn.active && !turn.sloppy && turn.cleanTime >= 0.45,
    bank: Math.round(state.bank),
    lastCleanBank: turn.lastCleanBank,
  };
}
