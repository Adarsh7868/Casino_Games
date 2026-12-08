import { useEffect, useState } from 'react';
import { verifyRoll } from '../fairness';

interface Props {
  serverSeed?: string;
  clientSeed?: string;
  nonce?: number;
  expectedHash?: string;
  expectedRoll?: number;
  readOnly?: boolean;
}

type Result = Awaited<ReturnType<typeof verifyRoll>>;

export function Verifier(props: Props) {
  const [serverSeed, setServerSeed] = useState(props.serverSeed ?? '');
  const [clientSeed, setClientSeed] = useState(props.clientSeed ?? '');
  const [nonce, setNonce] = useState(String(props.nonce ?? 0));
  const [result, setResult] = useState<Result | null>(null);

  useEffect(() => {
    if (!serverSeed || !clientSeed || nonce === '') {
      setResult(null);
      return;
    }
    let cancelled = false;
    verifyRoll(serverSeed, clientSeed, Number(nonce)).then(
      (r) => !cancelled && setResult(r),
      () => setResult(null), // Web Crypto needs https or localhost
    );
    return () => {
      cancelled = true;
    };
  }, [serverSeed, clientSeed, nonce]);

  return (
    <div>
      {!props.readOnly && (
        <div className="verify-inputs">
          <input
            className="input"
            placeholder="Server seed"
            value={serverSeed}
            onChange={(e) => setServerSeed(e.target.value.trim())}
          />
          <input
            className="input"
            placeholder="Client seed"
            value={clientSeed}
            onChange={(e) => setClientSeed(e.target.value.trim())}
          />
          <input
            className="input"
            placeholder="Nonce"
            inputMode="numeric"
            value={nonce}
            onChange={(e) => setNonce(e.target.value.replace(/\D/g, ''))}
          />
        </div>
      )}

      {result ? (
        <dl className="kv">
          <dt>SHA-256(server seed)</dt>
          <dd>
            {result.hash} {props.expectedHash && <Check ok={result.hash === props.expectedHash} />}
          </dd>
          <dt>HMAC-SHA256</dt>
          <dd>{result.hmac}</dd>
          <dt>First 52 bits / 2^52</dt>
          <dd>{result.float.toFixed(10)}</dd>
          <dt>Roll = floor(x × 101)</dt>
          <dd>
            <strong>{result.roll}</strong> {props.expectedRoll !== undefined && <Check ok={result.roll === props.expectedRoll} />}
          </dd>
        </dl>
      ) : (
        <p className="muted small">Enter a revealed server seed, a client seed and a nonce.</p>
      )}
    </div>
  );
}

function Check({ ok }: { ok: boolean }) {
  return <span className={ok ? 'win' : 'lose'}>{ok ? '✓ matches' : '✗ does not match'}</span>;
}
