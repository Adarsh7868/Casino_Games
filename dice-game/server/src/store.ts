import { randomUUID } from 'node:crypto';
import type { Direction } from './game/dice.js';
import { createSeedPair } from './seeds.js';

// Everything lives in memory, so it resets when the server restarts.

export interface SeedPair {
  serverSeed: string;
  serverSeedHash: string;
  clientSeed: string;
  nonce: number; // number of bets made with this pair so far
  revealed: boolean;
}

export interface Bet {
  id: string;
  requestId: string;
  createdAt: string;
  betCents: number;
  direction: Direction;
  target: number;
  multiplierHundredths: number;
  roll: number;
  won: boolean;
  payoutCents: number;
  seed: SeedPair;
  nonce: number;
}

export interface Player {
  id: string;
  balanceCents: number;
  seed: SeedPair;
  previousSeed: SeedPair | null;
  bets: Bet[]; // newest first
  transactions: Set<string>; // wallet tx ids already processed
  stats: { bets: number; wins: number; wageredCents: number; paidOutCents: number };
}

export type Store = Map<string, Player>;

export function createPlayer(balanceCents: number): Player {
  return {
    id: randomUUID(),
    balanceCents,
    seed: createSeedPair(),
    previousSeed: null,
    bets: [],
    transactions: new Set(),
    stats: { bets: 0, wins: 0, wageredCents: 0, paidOutCents: 0 },
  };
}
