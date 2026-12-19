// The people on the radio and the ramp. Chu Tu is the Cua Van mechanic; Hanh runs the radio.
export const MECHANIC = {
  name: 'CHU TU',
  role: 'Ramp mechanic · Cua Van',
  quote: 'Five minutes for a refit, nine for a refuel. The storm takes eleven if you patch her. Pick with your head, not your heart.',
  shortQuote: 'Refit is five. Refuel is nine. The storm does not wait for either.',
};

export const RADIO_OPERATOR = {
  name: 'HANH',
  role: 'Cua Van radio',
};

export function mechanicQuote(sortieId = 5) {
  if (sortieId <= 4) return 'Tanks first, then the float. Do not make me patch you twice.';
  if (sortieId <= 6) return 'Gust front is chewing the paint off her. Refit saves you four minutes.';
  if (sortieId <= 8) return 'The wall is close. Every minute you spend here is a minute it spends on you.';
  return 'Last one, Linh. Bring everyone home.';
}

export function mechanicLine(optionId) {
  if (optionId === 'refuel') return 'Chu Tu: Heavy tanks, heavy boat. She will climb like a brick, but she will fly.';
  if (optionId === 'repair') return 'Chu Tu: Float is patched. Eleven minutes gone, but she will not dig in.';
  return 'Chu Tu: Lean mixture. Five minutes. Saves you four minutes over a refuel.';
}

export function crewNames() {
  return { pilot: 'LINH', mechanic: 'CHU TU', radio: 'HANH', aircraft: 'HAI AU 07' };
}
