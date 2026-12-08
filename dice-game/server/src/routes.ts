import { Router, type RequestHandler } from 'express';
import { z } from 'zod';
import { placeBet } from './bets.js';
import type { GameConfig } from './config.js';
import { HttpError } from './errors.js';
import { winCountLimits } from './game/dice.js';
import { rotateSeeds } from './seeds.js';
import { createPlayer, type Bet, type Player, type SeedPair, type Store } from './store.js';

const betSchema = z.object({
  requestId: z.string().min(8).max(64),
  betCents: z.number().int().positive(),
  direction: z.enum(['over', 'under']),
  target: z.number().int().min(0).max(100),
});

const rotateSchema = z.object({
  clientSeed: z
    .string()
    .trim()
    .min(1)
    .max(64)
    .regex(/^[\x21-\x7E]+$/, 'Client seed can only use letters, numbers and symbols (no spaces)')
    .optional(),
});

function parse<S extends z.ZodType>(schema: S, body: unknown): z.output<S> {
  const result = schema.safeParse(body ?? {});
  if (!result.success) {
    const issue = result.error.issues[0];
    throw new HttpError(400, 'INVALID_INPUT', `${issue?.path.join('.')}: ${issue?.message}`);
  }
  return result.data;
}

// What the client gets to see. The active server seed is never sent.
const seedInfo = (seed: SeedPair) => ({
  serverSeedHash: seed.serverSeedHash,
  clientSeed: seed.clientSeed,
  nonce: seed.nonce,
});

const betInfo = (bet: Bet) => ({
  id: bet.id,
  createdAt: bet.createdAt,
  betCents: bet.betCents,
  direction: bet.direction,
  target: bet.target,
  multiplier: bet.multiplierHundredths / 100,
  roll: bet.roll,
  won: bet.won,
  payoutCents: bet.payoutCents,
  profitCents: bet.payoutCents - bet.betCents,
  serverSeedHash: bet.seed.serverSeedHash,
  clientSeed: bet.seed.clientSeed,
  nonce: bet.nonce,
  serverSeed: bet.seed.revealed ? bet.seed.serverSeed : null,
});

export function createRoutes(store: Store, game: GameConfig) {
  const router = Router();

  const auth: RequestHandler = (req, res, next) => {
    const player = store.get(req.header('x-player-id') ?? '');
    if (!player) throw new HttpError(401, 'SESSION_EXPIRED', 'Session not found');
    res.locals.player = player;
    next();
  };

  router.get('/config', (_req, res) => {
    res.json({ ...game, winCount: winCountLimits(game.houseEdgeBps) });
  });

  // Resume a guest player, or create one with a demo balance.
  router.post('/session', (req, res) => {
    let player = store.get(String(req.body?.playerId ?? ''));
    if (!player) {
      player = createPlayer(game.startingBalanceCents);
      store.set(player.id, player);
    }
    res.json({
      playerId: player.id,
      balanceCents: player.balanceCents,
      seed: seedInfo(player.seed),
      previousSeed: player.previousSeed && { ...seedInfo(player.previousSeed), serverSeed: player.previousSeed.serverSeed },
      stats: player.stats,
    });
  });

  router.post('/bets', auth, (req, res) => {
    const player: Player = res.locals.player;
    const bet = placeBet(player, parse(betSchema, req.body), game);
    res.json({ bet: betInfo(bet), balanceCents: player.balanceCents, seed: seedInfo(player.seed), stats: player.stats });
  });

  router.get('/bets', auth, (_req, res) => {
    const player: Player = res.locals.player;
    res.json({ bets: player.bets.map(betInfo) });
  });

  router.post('/seeds/rotate', auth, (req, res) => {
    const player: Player = res.locals.player;
    const { clientSeed } = parse(rotateSchema, req.body);
    rotateSeeds(player, clientSeed);
    const previous = player.previousSeed!;
    res.json({ previousSeed: { ...seedInfo(previous), serverSeed: previous.serverSeed }, seed: seedInfo(player.seed) });
  });

  router.post('/wallet/refill', auth, (_req, res) => {
    const player: Player = res.locals.player;
    player.balanceCents = Math.max(player.balanceCents, game.startingBalanceCents);
    res.json({ balanceCents: player.balanceCents });
  });

  router.use(() => {
    throw new HttpError(404, 'NOT_FOUND', 'Not found');
  });

  return router;
}
