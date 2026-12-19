// Turns a hard touchdown, bounce, porpoise or water loop into an incident with numbers and radio words.
export function classifyIncident(input = {}) {
  const sink = Math.abs(Number(input.sinkFpm) || 0);
  const grade = input.grade || (sink > 520 ? 'HARD' : sink > 300 ? 'BOUNCE' : 'FIRM');
  const damage = input.damage || { gear: 0, hull: 0, total: 0 };
  const gearBefore = input.gearBefore ?? 100;
  const hullBefore = input.hullBefore ?? 100;
  const floatLBefore = input.floatLBefore ?? 100;
  const floatRBefore = input.floatRBefore ?? 100;
  const floatAfter = Math.max(0, Math.round((floatLBefore + floatRBefore) / 2 - damage.hull * 0.35));
  const incident = {
    type: grade,
    sinkFpm: Math.round(sink),
    gearBefore,
    gearAfter: Math.max(0, gearBefore - damage.gear),
    hullBefore,
    hullAfter: Math.max(0, hullBefore - damage.hull),
    floatAfter,
    damage,
    swellPhase: input.swellPhase || 'MID',
    speedKt: Math.round(input.speedKt || 0),
    offsetM: Number((input.offsetM || 0).toFixed(1)),
    crabDeg: Math.round(input.crabDeg || 0),
    notes: input.notes || [],
  };
  incident.line = incidentLine(incident);
  incident.radio = incidentRadio(incident);
  return incident;
}

export function incidentLine(incident) {
  const type = incident.type === 'GREASER' || incident.type === 'FIRM' ? incident.type : `HARD ${incident.sinkFpm}FPM`;
  if (incident.type === 'GREASER' || incident.type === 'FIRM') {
    return `${incident.type} ${incident.sinkFpm}FPM · GEAR ${incident.gearAfter} · HULL ${incident.hullAfter}`;
  }
  return `${type} ${incident.sinkFpm}FPM · GEAR ${incident.gearAfter} · HULL ${incident.hullAfter}`;
}

export function incidentRadio(incident) {
  if (incident.type === 'GREASER') return 'HANH: Silk. Hai Au 07, that is a greaser.';
  if (incident.type === 'FIRM') return 'HANH: Firm and safe. Hai Au 07, welcome down.';
  if (incident.type === 'BOUNCE') return 'HANH: She bounced! Hold her off, ease the power, set her down again.';
  if (incident.type === 'PORPOISE') return 'HANH: Float dig! Ease back, keep the nose up, do not let her porpoise.';
  if (incident.type === 'HARD') return `HANH: Hard landing, ${incident.sinkFpm} feet per minute. Gear ${incident.gearAfter}, hull ${incident.hullAfter}. Get her to the ramp.`;
  return 'HANH: She is digging in! Water loop! Cut the power!';
}

export function buildCrash(input = {}) {
  const reason = input.reason || 'WATER LOOP';
  const speed = Math.round(input.speedKt || 0);
  const crab = Math.round(input.crabDeg || 0);
  const bank = Math.round(input.bankDeg || 0);
  const floatL = Math.round(input.floatL ?? 100);
  const floatR = Math.round(input.floatR ?? 100);
  const map = {
    'WATER LOOP': `Crab ${crab}° at touchdown. The port float digs, the hull slews, spray buries the windscreen.`,
    'FLOAT DIG': `Float dig at ${speed} kt. Asymmetric floats ${floatL}/${floatR}. The wing tip kisses the swell.`,
    'STALL': `Airframe stalled at ${speed} kt. Buffet, wing drop, no authority left to flare.`,
    'AIRFRAME': 'Airframe at 0%. Hai Au 07 breaks up in the squall.',
    'DRY TANK': 'Dry tanks. Both engines quit before the lane.',
    'WALL': 'The squall wall catches Hai Au 07 before landfall.',
    'HARD SINK': `Sink ${input.sinkFpm || 0} fpm. The hull breaches on impact.`,
  };
  return {
    reason,
    title: reason,
    detail: map[reason] || map['WATER LOOP'],
    speedKt: speed,
    crabDeg: crab,
    bankDeg: bank,
    floatL,
    floatR,
    spray: 1,
    radio: reason === 'WATER LOOP' || reason === 'FLOAT DIG'
      ? 'HANH: Water loop! Hai Au 07 is down hard — rescue boat is moving!'
      : 'HANH: Hai Au 07, we lost you. Mayday, mayday.',
  };
}
