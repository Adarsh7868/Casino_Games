import { createHmac } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import { placeBet } from '../src/bets.js';
import { gameConfig } from '../src/config.js';
import { rollFromFloat } from '../src/game/dice.js';
import { hashServerSeed, provablyFairFloat } from '../src/game/rng.js';
import { rotateSeeds } from '../src/seeds.js';
import { createPlayer } from '../src/store.js';

describe('provably fair', () => {
  it('uses SHA-256 for the seed hash', () => {
    expect(hashServerSeed('abc')).toBe('ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad');
  });

  it('takes the first 52 bits of HMAC_SHA256(serverSeed, "clientSeed-nonce")', () => {
    const hmac = createHmac('sha256', 'server').update('client-7').digest('hex');
    expect(provablyFairFloat('server', 'client', 7)).toBe(parseInt(hmac.slice(0, 13), 16) / 2 ** 52);
  });

  it('every roll can be recomputed after the server seed is revealed', () => {
    const player = createPlayer(gameConfig.startingBalanceCents);
    const committedHash = player.seed.serverSeedHash;

    for (let i = 0; i < 20; i++) {
      placeBet(player, { requestId: `request-${i}`, betCents: 100, direction: 'over', target: 49 }, gameConfig);
    }
    rotateSeeds(player);
    const revealed = player.previousSeed!;

    expect(hashServerSeed(revealed.serverSeed)).toBe(committedHash);
    for (const bet of player.bets) {
      expect(rollFromFloat(provablyFairFloat(revealed.serverSeed, bet.seed.clientSeed, bet.nonce))).toBe(bet.roll);
    }
    expect(player.bets.map((b) => b.nonce).sort((a, b) => a - b)).toEqual([...Array(20).keys()]);
  });
});
