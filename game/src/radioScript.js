// Radio lines for every phase. Hanh keeps the pilot oriented; the lines carry numbers from state.
export function radioLine(context, state = {}) {
  switch (context) {
    case 'intro':
      return `HANH: Hai Au 07, Cua Van. ${state.story || 'Lane is yours.'}`;
    case 'ring':
      return `HANH: Ring ${state.ringNumber || ''} threaded. Plus six thousand. Keep her in the gate.`;
    case 'ringMiss':
      return `HANH: Missed the ring — ${state.reason || 'speed'}. Reset and fly the next one.`;
    case 'clean':
      return 'HANH: Clean turn. That is the turn we want.';
    case 'sloppy':
      return 'HANH: Sloppy turn. Wings level, start again.';
    case 'bingo':
      return 'HANH: Fuel is low. Straight in or press on — your call, Hai Au 07.';
    case 'goAround':
      return 'HANH: Sinking hard. Go around or continue — your call.';
    case 'downdraught':
      return `HANH: Downdraught, ${Math.round(Math.abs(state.downdraught || 0))} feet per minute. Add power.`;
    case 'stable':
      return 'HANH: Stable. Hold the gate and bring her down easy.';
    case 'unstable':
      return 'HANH: Unstable. Ease the sink or go around.';
    case 'flare':
      return 'HANH: Flare path lit. Wind three-one-zero, one-nine gusting three-two. Keep her steady, Hai Au 07.';
    case 'swell':
      return `HANH: Swell ${state.height || 1.8} metres, ${state.period || 7} second period. Wind three-one-zero, one-two gusting one-seven. Lane two-four lights are with you.`;
    case 'touchdown':
      return state.radio || 'HANH: Welcome down, Hai Au 07.';
    case 'turnaround':
      return 'HANH: Cua Van ramp, Hai Au 07. Chu Tu is waiting on the dock.';
    case 'debrief':
      return 'HANH: Everyone is home. The bay is quiet. Good flying, Linh.';
    case 'crash':
      return state.radio || 'HANH: Mayday, mayday. Hai Au 07 is down.';
    case 'wall':
      return 'HANH: The wall is on top of you. Get out.';
    case 'stormEye':
      return 'HANH: Storm eye on the chart. Mark it and keep flying.';
    default:
      return 'HANH: Hai Au 07, Cua Van. Radio check.';
  }
}

export function radioLinesForSortie(sortie) {
  return {
    intro: radioLine('intro', { story: sortie.story }),
    flare: radioLine('flare'),
    turnaround: radioLine('turnaround'),
  };
}
