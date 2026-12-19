// Mission goals and stage progression. Goals are checkboxes; stages advance by rings passed.
import { SORTIES } from './sorties.js';

export function createGoalState(sortie) {
  return sortie.goals.map((g) => ({ ...g, progress: 0, done: false }));
}

export function updateGoals(state, event = null) {
  const goals = state.goals || [];
  let changed = false;
  for (const g of goals) {
    let progress = g.progress;
    if (g.type === 'rings') progress = state.ringThreaded || 0;
    else if (g.type === 'cleanTurn') progress = state.cleanTurns || 0;
    else if (g.type === 'speedHold') progress = state.speedHoldSec || 0;
    else if (g.type === 'stormEye') progress = state.stormEyeSeen ? 1 : 0;
    else if (g.type === 'landing') progress = state.landed ? 1 : 0;
    const done = progress >= g.target;
    if (done !== g.done) {
      g.done = done;
      changed = true;
    }
    g.progress = progress;
  }
  return changed;
}

export function goalsDone(state) {
  return (state.goals || []).filter((g) => g.done).length;
}

export function goalsTotal(state) {
  return (state.goals || []).length;
}

export function stageForRing(sortie, ringIndex) {
  const stages = sortie.stages;
  for (let i = 0; i < stages.length; i += 1) {
    if (ringIndex < stages[i].ringEnd) return i;
  }
  return stages.length - 1;
}

export function stageInfo(sortie, ringIndex) {
  const index = stageForRing(sortie, ringIndex);
  return {
    index,
    number: index + 1,
    total: sortie.stages.length,
    name: sortie.stages[index].name,
    stage: sortie.stages[index],
  };
}

export function canLand(state, sortie) {
  const lastRing = sortie.rings - 1;
  return state.ringIndex >= lastRing || state.routeNm >= state.routeTotalNm - 0.35;
}

export function goalSummary(state) {
  return {
    done: goalsDone(state),
    total: goalsTotal(state),
    goals: state.goals || [],
  };
}

export function sortieGoalTemplate(sortieId) {
  const s = SORTIES.find((x) => x.id === Number(sortieId));
  return s ? s.goals : [];
}
