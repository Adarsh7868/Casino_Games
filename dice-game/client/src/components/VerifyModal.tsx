import { useEffect } from 'react';
import type { Bet } from '../types';
import { money } from '../utils';
import { Verifier } from './Verifier';

interface Props {
  bet: Bet;
  onClose: () => void;
  onRotate: () => void;
}

export function VerifyModal({ bet, onClose, onRotate }: Props) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  return (
    <div className="overlay" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-head">
          <h3>Verify bet</h3>
          <button className="link" onClick={onClose}>
            Close
          </button>
        </div>

        <p>
          Rolled <strong className={bet.won ? 'win' : 'lose'}>{bet.roll}</strong> on {bet.direction} {bet.target} (
          {bet.multiplier.toFixed(2)}x), {bet.won ? 'won' : 'lost'} {money(Math.abs(bet.profitCents))}.
        </p>

        {bet.serverSeed ? (
          <Verifier
            readOnly
            serverSeed={bet.serverSeed}
            clientSeed={bet.clientSeed}
            nonce={bet.nonce}
            expectedHash={bet.serverSeedHash}
            expectedRoll={bet.roll}
          />
        ) : (
          <>
            <dl className="kv">
              <dt>Server seed hash</dt>
              <dd>{bet.serverSeedHash}</dd>
              <dt>Client seed</dt>
              <dd>{bet.clientSeed}</dd>
              <dt>Nonce</dt>
              <dd>{bet.nonce}</dd>
            </dl>
            <p className="muted small">
              The server seed for this bet is still secret because you're still playing with it. Rotate your seeds to
              reveal it and check the roll.
            </p>
            <button className="btn primary" onClick={onRotate}>
              Rotate seeds
            </button>
          </>
        )}
      </div>
    </div>
  );
}
