export type Direction = 'over' | 'under';

export interface GameConfig {
  houseEdgeBps: number;
  minBetCents: number;
  maxBetCents: number;
  maxProfitCents: number;
  startingBalanceCents: number;
  winCount: { min: number; max: number };
}

export interface Seed {
  serverSeedHash: string;
  clientSeed: string;
  nonce: number;
}

export interface RevealedSeed extends Seed {
  serverSeed: string;
}

export interface Stats {
  bets: number;
  wins: number;
  wageredCents: number;
  paidOutCents: number;
}

export interface Bet {
  id: string;
  createdAt: string;
  betCents: number;
  direction: Direction;
  target: number;
  multiplier: number;
  roll: number;
  won: boolean;
  payoutCents: number;
  profitCents: number;
  serverSeedHash: string;
  clientSeed: string;
  nonce: number;
  serverSeed: string | null; // null until the seed pair is rotated
}

export interface Session {
  playerId: string;
  balanceCents: number;
  seed: Seed;
  previousSeed: RevealedSeed | null;
  stats: Stats;
}
