import type { Bet } from '../types';
import { money, signedMoney } from '../utils';

export function BetHistory({ bets, onVerify }: { bets: Bet[]; onVerify: (id: string) => void }) {
  if (bets.length === 0) return <p className="muted">No bets yet.</p>;

  return (
    <div className="table-wrap">
      <table>
        <thead>
          <tr>
            <th className="hide-mobile">Time</th>
            <th>Bet</th>
            <th>Target</th>
            <th>Roll</th>
            <th className="hide-mobile">Multiplier</th>
            <th>Profit</th>
            <th></th>
          </tr>
        </thead>
        <tbody>
          {bets.map((bet) => (
            <tr key={bet.id}>
              <td className="hide-mobile muted">{new Date(bet.createdAt).toLocaleTimeString()}</td>
              <td>{money(bet.betCents)}</td>
              <td>
                {bet.direction === 'under' ? '<' : '>'} {bet.target}
              </td>
              <td className={bet.won ? 'win' : 'lose'}>{bet.roll}</td>
              <td className="hide-mobile">{bet.multiplier.toFixed(2)}x</td>
              <td className={bet.won ? 'win' : 'lose'}>{signedMoney(bet.profitCents)}</td>
              <td>
                <button className="link" onClick={() => onVerify(bet.id)}>
                  Verify
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
