# Fair Dice

A simple provably fair dice game. Frontend is React + Vite, backend is Node + Express, both in TypeScript. It uses play money only.

I built it to learn how casino games work under the hood: how the random number is generated, how the house edge is built into the payouts, and how a player can check that a roll wasn't rigged.

![screenshot](docs/screenshots/game.png)

## How it works

### The game

You pick a target and choose to roll **under** or **over** it. The roll is a whole number from 0 to 100, so there are 101 possible results.

- Under 50 wins on 0–49 (50 winning results)
- Over 50 wins on 51–100 (50 winning results)
- Rolling exactly the target loses

### Payouts and house edge

The payout is calculated from the real chance of winning, minus the house edge:

```
multiplier = (1 - houseEdge) × 101 / winningResults     (rounded down to 2 decimals)
RTP        = chance of winning × multiplier
```

With the default 1% house edge, "under 50" has a 49.5% chance and pays 1.99x, so its RTP is 49.5% × 1.99 = 98.51%. Every target ends up with roughly the same 1% edge. The exact RTP is a little lower than 99% because the multiplier is rounded down.

The house edge is set with the `HOUSE_EDGE_BPS` env variable (basis points, `100` = 1%).

### Provably fair rolls

Each roll is generated like this:

```
hmac  = HMAC_SHA256(serverSeed, clientSeed + "-" + nonce)
float = first 13 hex chars of hmac / 2^52      (a number between 0 and 1)
roll  = floor(float × 101)
```

- Before you bet, the server shows you `SHA-256(serverSeed)`, so it can't change the seed later.
- You can set your own client seed, so the server can't pick a seed that's bad for you.
- The nonce goes up by 1 with every bet, so each roll is different.
- When you rotate seeds, the old server seed is revealed. You can then re-check every bet in the browser: click **Verify** on a bet, or use the Fairness tab.

### Other details

- Money is stored as integer cents, so there are no floating-point errors.
- Every bet has a `requestId`. If the same request is sent twice, the second one returns the first result instead of charging again.
- Bets that could win more than the max profit (10,000) are rejected instead of capped, so the RTP stays the same for big wins.
- Players and bets are kept in memory, so they reset when the server restarts.

## Running it

You need Node.js 20.19 or newer.

```bash
cd dice-game
npm install
npm run dev
```

Then open http://localhost:5173. The API runs on port 4000.

Other commands:

```bash
npm test            # server tests
npm run simulate    # checks the RTP with exact math + a 1M-roll simulation
npm run build       # build both apps
npm start           # run the built app (server serves the frontend on port 4000)
```

Example output of `npm run simulate`:

```
House edge 1%, 1,000,000 rounds per bet

bet        multiplier  exact RTP  simulated  std error
under 1    99.99x      99.000%    98.450%    0.990%
under 10   9.99x       98.911%    98.527%    0.298%
under 50   1.99x       98.515%    98.661%    0.099%
over 50    1.99x       98.515%    98.492%    0.099%
...

Exact RTP over every possible bet: 98.198% to 99.000%
```

## API

| Method | Route                | Description                                   |
| ------ | -------------------- | --------------------------------------------- |
| GET    | `/api/config`        | House edge and bet limits                     |
| POST   | `/api/session`       | Create or resume a guest player               |
| POST   | `/api/bets`          | Place a bet                                   |
| GET    | `/api/bets`          | Bet history                                   |
| POST   | `/api/seeds/rotate`  | Reveal the server seed and start a new one    |
| POST   | `/api/wallet/refill` | Reset the demo balance                        |

All routes except `/config` and `/session` need the `x-player-id` header.

## Project structure

```
server/src
  game/        dice math, RNG, RTP calculation (no I/O)
  bets.ts      placing a bet
  wallet.ts    debit / credit
  seeds.ts     seed creation and rotation
  routes.ts    Express routes
  store.ts     in-memory data
server/test    Vitest tests
client/src
  components/  UI
  useDiceGame.ts
  fairness.ts  verifying rolls in the browser
```
