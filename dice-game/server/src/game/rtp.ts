import { MAX_ROLL, OUTCOMES, isWin, multiplierHundredths, rollFromFloat, winCountFor, type Direction } from './dice.js';
import type { FloatRng } from './rng.js';

// RTP = sum of P(outcome) * payout(outcome). Dice only has 101 outcomes,
// so we can add them all up and get the exact value.
export function exactRtp(direction: Direction, target: number, houseEdgeBps: number) {
  const mult = multiplierHundredths(winCountFor(direction, target), houseEdgeBps) / 100;
  let rtp = 0;
  for (let roll = 0; roll <= MAX_ROLL; roll++) {
    if (isWin(roll, direction, target)) rtp += mult / OUTCOMES;
  }
  return rtp;
}

// Monte Carlo: play `rounds` bets of 1 unit and measure how much comes back.
export function simulate(direction: Direction, target: number, rounds: number, houseEdgeBps: number, rng: FloatRng) {
  const winCount = winCountFor(direction, target);
  const mult = multiplierHundredths(winCount, houseEdgeBps) / 100;

  let wins = 0;
  for (let i = 0; i < rounds; i++) {
    if (isWin(rollFromFloat(rng()), direction, target)) wins++;
  }

  const p = winCount / OUTCOMES;
  // each round returns either mult or 0, so the std dev is mult * sqrt(p(1-p))
  const stdError = (mult * Math.sqrt(p * (1 - p))) / Math.sqrt(rounds);

  return {
    hitRate: wins / rounds,
    measuredRtp: (wins / rounds) * mult,
    exactRtp: exactRtp(direction, target, houseEdgeBps),
    stdError,
  };
}
