export interface GameConfig {
  houseEdgeBps: number; // 100 = 1%
  minBetCents: number;
  maxBetCents: number;
  maxProfitCents: number;
  startingBalanceCents: number;
}

export const port = Number(process.env.PORT ?? 4000);

export const gameConfig: GameConfig = {
  houseEdgeBps: Number(process.env.HOUSE_EDGE_BPS ?? 100),
  minBetCents: 100, // 1.00
  maxBetCents: 100_000, // 1,000.00
  maxProfitCents: 1_000_000, // 10,000.00
  startingBalanceCents: 100_000, // 1,000.00
};

const edge = gameConfig.houseEdgeBps;
if (!Number.isInteger(edge) || edge < 0 || edge >= 5000) {
  throw new Error('HOUSE_EDGE_BPS must be a whole number between 0 and 4999');
}
