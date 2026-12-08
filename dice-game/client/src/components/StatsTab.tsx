import type { Bet, Stats } from '../types';
import { money, percent, signedMoney } from '../utils';

interface Props {
  stats: Stats;
  bets: Bet[];
  houseEdgeBps: number;
  multiplier: number;
  winChance: number;
}

export function StatsTab({ stats, bets, houseEdgeBps, multiplier, winChance }: Props) {
  const profit = stats.paidOutCents - stats.wageredCents;
  const rtp = stats.wageredCents > 0 ? stats.paidOutCents / stats.wageredCents : null;
  const edge = houseEdgeBps / 100;

  return (
    <div>
      <div className="stats">
        <div>
          <span>Bets</span>
          <strong>{stats.bets}</strong>
        </div>
        <div>
          <span>Wins</span>
          <strong>{stats.wins}</strong>
        </div>
        <div>
          <span>Wagered</span>
          <strong>{money(stats.wageredCents)}</strong>
        </div>
        <div>
          <span>Profit</span>
          <strong className={profit > 0 ? 'win' : profit < 0 ? 'lose' : ''}>{signedMoney(profit)}</strong>
        </div>
        <div>
          <span>Your RTP</span>
          <strong>{rtp === null ? '-' : percent(rtp)}</strong>
        </div>
      </div>

      <h4>Profit over your last {bets.length} bets</h4>
      <ProfitChart bets={bets} />

      <p className="muted small">
        The house edge is {edge}%, so over a long time the game pays back {100 - edge}% of what's bet (the RTP). Your
        current bet pays {multiplier.toFixed(2)}x with a {percent(winChance)} chance, so its exact RTP is{' '}
        {percent(winChance * multiplier)}. It's a bit under {100 - edge}% because payouts are rounded down to 2
        decimals. Your own RTP jumps around a lot and only gets close to this after thousands of rolls.
      </p>
    </div>
  );
}

function ProfitChart({ bets }: { bets: Bet[] }) {
  if (bets.length < 2) return <p className="muted small">Play a few rounds to see the chart.</p>;

  let total = 0;
  const points = [0, ...[...bets].reverse().map((b) => (total += b.profitCents))];
  const min = Math.min(...points);
  const range = Math.max(...points) - min || 1;
  const x = (i: number) => (i / (points.length - 1)) * 100;
  const y = (v: number) => 95 - ((v - min) / range) * 90;

  return (
    <svg className="chart" viewBox="0 0 100 100" preserveAspectRatio="none">
      <line x1="0" x2="100" y1={y(0)} y2={y(0)} stroke="#3a4560" vectorEffect="non-scaling-stroke" />
      <polyline
        points={points.map((v, i) => `${x(i)},${y(v)}`).join(' ')}
        fill="none"
        stroke="var(--accent)"
        strokeWidth="2"
        vectorEffect="non-scaling-stroke"
      />
    </svg>
  );
}
