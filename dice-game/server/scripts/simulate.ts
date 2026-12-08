// Prints the exact RTP and a Monte Carlo estimate for a few bets.
//   npm run simulate
//   npm run simulate -- --rounds 5000000 --edge 200
import { parseArgs } from 'node:util';
import { multiplierHundredths, targetFor, winCountLimits } from '../src/game/dice.js';
import { createFastRng } from '../src/game/rng.js';
import { exactRtp, simulate } from '../src/game/rtp.js';

const { values } = parseArgs({
  options: {
    rounds: { type: 'string', default: '1000000' },
    edge: { type: 'string', default: '100' },
  },
});
const rounds = Number(values.rounds);
const edge = Number(values.edge);

const pct = (x: number) => (x * 100).toFixed(3) + '%';
const limits = winCountLimits(edge);
const rng = createFastRng();

console.log(`House edge ${edge / 100}%, ${rounds.toLocaleString('en-US')} rounds per bet\n`);

const rows = [];
for (const direction of ['under', 'over'] as const) {
  for (const winCount of [1, 10, 25, 50, 75, limits.max]) {
    const target = targetFor(direction, winCount);
    const r = simulate(direction, target, rounds, edge, rng);
    rows.push({
      bet: `${direction} ${target}`,
      multiplier: (multiplierHundredths(winCount, edge) / 100).toFixed(2) + 'x',
      'exact RTP': pct(r.exactRtp),
      simulated: pct(r.measuredRtp),
      'std error': pct(r.stdError),
    });
  }
}
console.table(rows);

let min = 1;
let max = 0;
for (const direction of ['under', 'over'] as const) {
  for (let wc = limits.min; wc <= limits.max; wc++) {
    const rtp = exactRtp(direction, targetFor(direction, wc), edge);
    min = Math.min(min, rtp);
    max = Math.max(max, rtp);
  }
}
console.log(`\nExact RTP over every possible bet: ${pct(min)} to ${pct(max)}`);
