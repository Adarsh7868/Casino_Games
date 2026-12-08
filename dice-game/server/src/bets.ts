import { randomUUID } from 'node:crypto';
import type { GameConfig } from './config.js';
import {
  multiplierHundredths,
  payoutCents,
  resolveBet,
  rollFromFloat,
  winCountFor,
  winCountLimits,
  type Direction,
} from './game/dice.js';
import { provablyFairFloat } from './game/rng.js';
import { HttpError } from './errors.js';
import type { Bet, Player } from './store.js';
import { credit, debit } from './wallet.js';

const MAX_HISTORY = 100;

export interface BetRequest {
  requestId: string;
  betCents: number;
  direction: Direction;
  target: number;
}

export function placeBet(player: Player, req: BetRequest, game: GameConfig): Bet {
  // Same requestId again (e.g. the client retried) → return the bet we already made.
  const existing = player.bets.find((b) => b.requestId === req.requestId);
  if (existing) return existing;

  validate(player, req, game);

  const seed = player.seed;
  const nonce = seed.nonce;
  const roll = rollFromFloat(provablyFairFloat(seed.serverSeed, seed.clientSeed, nonce));
  const { won, multiplier, payoutCents } = resolveBet(req, roll, game.houseEdgeBps);

  const id = randomUUID();
  debit(player, `${id}:debit`, req.betCents);
  if (payoutCents > 0) credit(player, `${id}:credit`, payoutCents);
  seed.nonce++;

  const bet: Bet = {
    id,
    requestId: req.requestId,
    createdAt: new Date().toISOString(),
    betCents: req.betCents,
    direction: req.direction,
    target: req.target,
    multiplierHundredths: multiplier,
    roll,
    won,
    payoutCents,
    seed,
    nonce,
  };
  player.bets.unshift(bet);
  if (player.bets.length > MAX_HISTORY) player.bets.pop();

  player.stats.bets++;
  if (won) player.stats.wins++;
  player.stats.wageredCents += req.betCents;
  player.stats.paidOutCents += payoutCents;

  return bet;
}

function validate(player: Player, { betCents, direction, target }: BetRequest, game: GameConfig) {
  if (betCents < game.minBetCents) {
    throw new HttpError(400, 'BET_TOO_SMALL', `Minimum bet is ${money(game.minBetCents)}`);
  }
  if (betCents > game.maxBetCents) {
    throw new HttpError(400, 'BET_TOO_LARGE', `Maximum bet is ${money(game.maxBetCents)}`);
  }

  const winCount = winCountFor(direction, target);
  const limits = winCountLimits(game.houseEdgeBps);
  if (winCount < limits.min || winCount > limits.max) {
    throw new HttpError(400, 'INVALID_TARGET', 'Target is out of range');
  }

  // Reject the bet instead of capping the win, otherwise players would get
  // a lower RTP than advertised on big wins.
  const profit = payoutCents(betCents, multiplierHundredths(winCount, game.houseEdgeBps)) - betCents;
  if (profit > game.maxProfitCents) {
    throw new HttpError(400, 'MAX_PROFIT_EXCEEDED', `Max profit per bet is ${money(game.maxProfitCents)}`);
  }

  if (betCents > player.balanceCents) {
    throw new HttpError(402, 'INSUFFICIENT_FUNDS', 'Not enough balance');
  }
}

const money = (cents: number) => (cents / 100).toFixed(2);
