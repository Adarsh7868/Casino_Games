// Dice math. Pure functions, no I/O.
//
// A roll is a whole number from 0 to 100 (101 outcomes).
//   under n  wins on 0..n-1    → n winning outcomes
//   over n   wins on n+1..100  → 100-n winning outcomes
// Rolling exactly the target loses either way.
//
// multiplier = (1 - houseEdge) * 101 / winCount, rounded down to 2 decimals,
// so every target has the same RTP.

export const OUTCOMES = 101;
export const MAX_ROLL = 100;
export const BPS = 10_000; // house edge is in basis points, 100 = 1%

export type Direction = 'over' | 'under';

export function winCountFor(direction: Direction, target: number) {
  return direction === 'under' ? target : MAX_ROLL - target;
}

export function targetFor(direction: Direction, winCount: number) {
  return direction === 'under' ? winCount : MAX_ROLL - winCount;
}

export function isWin(roll: number, direction: Direction, target: number) {
  return direction === 'under' ? roll < target : roll > target;
}

export function rollFromFloat(p: number) {
  return Math.min(MAX_ROLL, Math.floor(p * OUTCOMES));
}

// Multiplier in hundredths (199 = 1.99x). Integer math, so no float rounding issues.
export function multiplierHundredths(winCount: number, houseEdgeBps: number) {
  if (!Number.isInteger(winCount) || winCount < 1 || winCount > MAX_ROLL) {
    throw new RangeError(`invalid winCount: ${winCount}`);
  }
  return Math.floor(((BPS - houseEdgeBps) * OUTCOMES) / (100 * winCount));
}

export function payoutCents(betCents: number, multHundredths: number) {
  return Math.floor((betCents * multHundredths) / 100);
}

// Playable range: 1 to 98 winning outcomes, and a win has to pay more than 1x.
export function winCountLimits(houseEdgeBps: number) {
  let max = 98;
  while (max > 1 && multiplierHundredths(max, houseEdgeBps) <= 100) max--;
  return { min: 1, max };
}

export function resolveBet(
  bet: { betCents: number; direction: Direction; target: number },
  roll: number,
  houseEdgeBps: number,
) {
  const multiplier = multiplierHundredths(winCountFor(bet.direction, bet.target), houseEdgeBps);
  const won = isWin(roll, bet.direction, bet.target);
  return { won, multiplier, payoutCents: won ? payoutCents(bet.betCents, multiplier) : 0 };
}
