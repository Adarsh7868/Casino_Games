import { describe, expect, it } from 'vitest';
import {
  MAX_ROLL,
  OUTCOMES,
  isWin,
  multiplierHundredths,
  resolveBet,
  rollFromFloat,
  targetFor,
  winCountFor,
  winCountLimits,
} from '../src/game/dice.js';
import { createFastRng } from '../src/game/rng.js';
import { exactRtp, simulate } from '../src/game/rtp.js';

const EDGE = 100; // 1%
const limits = winCountLimits(EDGE);

function allBets() {
  const bets = [];
  for (const direction of ['under', 'over'] as const) {
    for (let wc = limits.min; wc <= limits.max; wc++) bets.push({ direction, target: targetFor(direction, wc) });
  }
  return bets;
}

describe('dice math', () => {
  it('a roll equal to the target loses both ways', () => {
    expect(isWin(49, 'under', 50)).toBe(true);
    expect(isWin(50, 'under', 50)).toBe(false);
    expect(isWin(50, 'over', 50)).toBe(false);
    expect(isWin(51, 'over', 50)).toBe(true);
  });

  it('winCountFor matches counting the winning rolls by hand', () => {
    for (const { direction, target } of allBets()) {
      let wins = 0;
      for (let roll = 0; roll <= MAX_ROLL; roll++) if (isWin(roll, direction, target)) wins++;
      expect(wins).toBe(winCountFor(direction, target));
    }
  });

  it('maps [0, 1) onto rolls 0..100', () => {
    expect(rollFromFloat(0)).toBe(0);
    expect(rollFromFloat(0.5)).toBe(50);
    expect(rollFromFloat(0.99999999)).toBe(100);
  });

  it('calculates multipliers', () => {
    expect(multiplierHundredths(50, EDGE)).toBe(199); // under 50 → 1.99x
    expect(multiplierHundredths(1, EDGE)).toBe(9999); // 1 winning roll → 99.99x
    expect(multiplierHundredths(50, 0)).toBe(202); // no edge → fair 101/50
    expect(() => multiplierHundredths(0, EDGE)).toThrow();
  });

  it('pays bet × multiplier rounded down to the cent', () => {
    expect(resolveBet({ betCents: 137, direction: 'under', target: 50 }, 10, EDGE)).toEqual({
      won: true,
      multiplier: 199,
      payoutCents: 272,
    });
    expect(resolveBet({ betCents: 137, direction: 'under', target: 50 }, 50, EDGE).payoutCents).toBe(0);
  });
});

describe('RTP', () => {
  it('under 50 has an exact RTP of 49.5% × 1.99 = 98.51%', () => {
    expect(exactRtp('under', 50, EDGE)).toBeCloseTo((50 / 101) * 1.99, 10);
  });

  it('is never above 99% and only loses a little to rounding', () => {
    for (const { direction, target } of allBets()) {
      const rtp = exactRtp(direction, target, EDGE);
      expect(rtp).toBeLessThanOrEqual(0.99 + 1e-12);
      expect(rtp).toBeGreaterThan(0.98);
    }
  });

  it('simulation lands close to the exact value', () => {
    const r = simulate('over', 49, 200_000, EDGE, createFastRng());
    expect(Math.abs(r.measuredRtp - r.exactRtp)).toBeLessThan(4 * r.stdError);
    expect(r.hitRate).toBeCloseTo(51 / OUTCOMES, 1);
  });
});
