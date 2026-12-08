import { type CSSProperties, useEffect, useRef, useState } from 'react';
import type { Bet, Direction } from '../types';
import { ROLL_MS } from '../useDiceGame';
import { signedMoney } from '../utils';
import { Die } from './Die';

interface Props {
  direction: Direction;
  target: number;
  minTarget: number;
  maxTarget: number;
  multiplier: number;
  winChance: number;
  lastBet: Bet | null;
  landed: boolean;
  onTarget: (target: number) => void;
  onFlip: () => void;
}

export function DiceBoard(props: Props) {
  const { direction, target, minTarget, maxTarget, multiplier, winChance, lastBet, landed, onTarget, onFlip } = props;
  const shownRoll = useCountUp(lastBet?.roll ?? 0);

  // no color until the marker has finished sliding
  const state = !lastBet ? '' : !landed ? 'pending' : lastBet.won ? 'win' : 'lose';

  const rail =
    direction === 'under'
      ? `linear-gradient(to right, var(--win) ${target}%, var(--lose) ${target}%)`
      : `linear-gradient(to right, var(--lose) ${target}%, var(--win) ${target}%)`;

  let message = `Roll ${direction} ${target} to win`;
  if (lastBet && landed) message = lastBet.won ? `You won ${signedMoney(lastBet.profitCents)}` : 'You lost';

  return (
    <div className="panel board" style={{ '--roll-ms': `${ROLL_MS}ms` } as CSSProperties}>
      <div className="roll-display">
        <Die roll={lastBet?.roll ?? null} rollId={lastBet?.id ?? null} state={state} />
        <div className={`result ${state}`}>{lastBet ? Math.round(shownRoll) : '?'}</div>
      </div>
      <p className="result-text">{message}</p>

      <div className="slider">
        <div className="rail" style={{ background: rail }}>
          {lastBet && (
            <div className={`marker ${state}`} style={{ left: `${lastBet.roll}%` }}>
              {lastBet.roll}
            </div>
          )}
        </div>
        <input
          type="range"
          min={0}
          max={100}
          value={target}
          aria-label="Target"
          onChange={(e) => onTarget(Math.min(maxTarget, Math.max(minTarget, Number(e.target.value))))}
        />
      </div>
      <div className="scale">
        <span>0</span>
        <span>25</span>
        <span>50</span>
        <span>75</span>
        <span>100</span>
      </div>

      <div className="odds">
        <div>
          <span>Multiplier</span>
          <strong>{multiplier.toFixed(2)}x</strong>
        </div>
        <div>
          <span>Roll {direction}</span>
          <button className="flip" onClick={onFlip} title="Switch between over and under">
            {target} ⇄
          </button>
        </div>
        <div>
          <span>Win chance</span>
          <strong>{(winChance * 100).toFixed(2)}%</strong>
        </div>
      </div>
    </div>
  );
}

// Animates the big number from the last roll to the new one.
function useCountUp(value: number) {
  const [shown, setShown] = useState(value);
  const current = useRef(value);

  useEffect(() => {
    const from = current.current;
    const start = performance.now();
    let frame = 0;
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / ROLL_MS);
      current.current = from + (value - from) * (1 - (1 - t) ** 3);
      setShown(current.current);
      if (t < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [value]);

  return shown;
}
