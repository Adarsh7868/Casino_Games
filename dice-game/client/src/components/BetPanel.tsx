import { signedMoney } from '../utils';

interface Props {
  amount: string;
  onAmount: (amount: string) => void;
  betCents: number;
  minBetCents: number;
  profitCents: number;
  houseEdgeBps: number;
  problem: string;
  error: string;
  rolling: boolean;
  onRoll: () => void;
}

export function BetPanel(props: Props) {
  const { amount, onAmount, betCents, minBetCents, profitCents, houseEdgeBps, problem, error, rolling, onRoll } = props;

  function scale(factor: number) {
    if (Number.isNaN(betCents)) return;
    onAmount((Math.max(minBetCents, Math.floor(betCents * factor)) / 100).toFixed(2));
  }

  const edge = houseEdgeBps / 100;

  return (
    <div className="panel bet-panel">
      <div className="field">
        <span>Bet amount</span>
        <div className="amount">
          <input
            className="input"
            inputMode="decimal"
            aria-label="Bet amount"
            value={amount}
            onChange={(e) => onAmount(e.target.value)}
          />
          <button className="btn" onClick={() => scale(0.5)}>
            ½
          </button>
          <button className="btn" onClick={() => scale(2)}>
            2×
          </button>
        </div>
      </div>

      <div className="field">
        <span>Profit on win</span>
        <input
          className="input"
          readOnly
          aria-label="Profit on win"
          value={Number.isNaN(profitCents) ? '' : signedMoney(profitCents)}
        />
      </div>

      <button className="btn primary roll-btn" disabled={rolling || !!problem} onClick={onRoll}>
        {rolling ? 'Rolling...' : 'Roll'}
      </button>
      {(problem || error) && <p className="error">{problem || error}</p>}

      <p className="muted small edge">
        House edge {edge}% · RTP {100 - edge}%
      </p>
    </div>
  );
}
