import { beforeEach, describe, expect, it } from 'vitest';
import { placeBet, type BetRequest } from '../src/bets.js';
import { gameConfig as game } from '../src/config.js';
import { createPlayer, type Player } from '../src/store.js';

let player: Player;
let n = 0;

const bet = (over: Partial<BetRequest> = {}): BetRequest => ({
  requestId: `request-${++n}`,
  betCents: 1_000,
  direction: 'under',
  target: 50,
  ...over,
});

const errorCode = (fn: () => unknown) => {
  try {
    fn();
  } catch (err) {
    return (err as { code?: string }).code;
  }
  return 'no error';
};

beforeEach(() => {
  player = createPlayer(game.startingBalanceCents);
});

describe('placeBet', () => {
  it('takes the stake and pays the win', () => {
    const b = placeBet(player, bet(), game);
    expect(b.payoutCents).toBe(b.won ? 1_990 : 0);
    expect(player.balanceCents).toBe(game.startingBalanceCents - 1_000 + b.payoutCents);
  });

  it('does not charge twice for the same requestId', () => {
    const req = bet();
    const first = placeBet(player, req, game);
    const balance = player.balanceCents;
    const second = placeBet(player, req, game);
    expect(second.id).toBe(first.id);
    expect(player.balanceCents).toBe(balance);
    expect(player.stats.bets).toBe(1);
  });

  it('uses a new nonce for every bet', () => {
    const a = placeBet(player, bet(), game);
    const b = placeBet(player, bet(), game);
    expect(b.nonce).toBe(a.nonce + 1);
  });

  it('keeps stats', () => {
    for (let i = 0; i < 10; i++) placeBet(player, bet(), game);
    const paid = player.bets.reduce((sum, b) => sum + b.payoutCents, 0);
    expect(player.stats).toMatchObject({ bets: 10, wageredCents: 10_000, paidOutCents: paid });
  });

  it('rejects bad bets', () => {
    expect(errorCode(() => placeBet(player, bet({ betCents: 50 }), game))).toBe('BET_TOO_SMALL');
    expect(errorCode(() => placeBet(player, bet({ betCents: 200_000 }), game))).toBe('BET_TOO_LARGE');
    expect(errorCode(() => placeBet(player, bet({ target: 0 }), game))).toBe('INVALID_TARGET');
    expect(errorCode(() => placeBet(player, bet({ direction: 'over', target: 100 }), game))).toBe('INVALID_TARGET');
    // 1,000 at 99.99x would win ~99,000, above the 10,000 max profit
    expect(errorCode(() => placeBet(player, bet({ betCents: 100_000, target: 1 }), game))).toBe('MAX_PROFIT_EXCEEDED');
  });

  it('rejects bets bigger than the balance', () => {
    player.balanceCents = 500;
    expect(errorCode(() => placeBet(player, bet(), game))).toBe('INSUFFICIENT_FUNDS');
    expect(player.balanceCents).toBe(500);
  });
});
