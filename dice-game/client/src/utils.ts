import type { Direction } from './types';

export const winCountFor = (direction: Direction, target: number) => (direction === 'under' ? target : 100 - target);
export const targetFor = (direction: Direction, winCount: number) => (direction === 'under' ? winCount : 100 - winCount);

// Same formula as the server (server/src/game/dice.ts), only used to preview the odds.
export const multiplierHundredths = (winCount: number, houseEdgeBps: number) =>
  Math.floor(((10_000 - houseEdgeBps) * 101) / (100 * winCount));

export const money = (cents: number) =>
  (cents / 100).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

export const signedMoney = (cents: number) => (cents > 0 ? '+' : cents < 0 ? '-' : '') + money(Math.abs(cents));

export const percent = (x: number) => (x * 100).toFixed(2) + '%';
