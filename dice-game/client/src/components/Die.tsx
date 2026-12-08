import { useState } from 'react';

// Pip positions on a 3x3 grid (0 = top-left, 8 = bottom-right).
const PIPS: Record<number, number[]> = {
  1: [4],
  2: [0, 8],
  3: [0, 4, 8],
  4: [0, 2, 6, 8],
  5: [0, 2, 4, 6, 8],
  6: [0, 2, 3, 5, 6, 8],
};

// [rotateX, rotateY] that brings each face to the front. Must match the face
// placement in styles.css (.face-1 ... .face-6).
const FACE_TURN: Record<number, [number, number]> = {
  1: [0, 0],
  2: [90, 0],
  3: [0, -90],
  4: [0, 90],
  5: [-90, 0],
  6: [0, 180],
};

interface Props {
  roll: number | null; // 0..100, null before the first bet
  rollId: string | null; // changes once per bet, starts a new tumble
  state: string; // '', 'pending', 'win', 'lose'
}

// Decorative 3D die. The real result is the 0-100 number next to it; the face
// it lands on is just derived from that number so the same roll always looks
// the same.
export function Die({ roll, rollId, state }: Props) {
  // Whole turns per axis only ever go up, so every new roll spins forward
  // through at least two full turns before settling on its face.
  const [spin, setSpin] = useState({ id: rollId, x: 0, y: 0, count: 0 });
  if (spin.id !== rollId) {
    const extra = (roll ?? 0) % 2; // vary the tumble a little between rolls
    setSpin({ id: rollId, x: spin.x + 2 + extra, y: spin.y + 3 - extra, count: spin.count + 1 });
  }

  const face = roll === null ? 1 : (roll % 6) + 1;
  const [fx, fy] = FACE_TURN[face];
  const transform = `rotateX(${spin.x * 360 + fx}deg) rotateY(${spin.y * 360 + fy}deg)`;

  // Alternating between two identical keyframes restarts the hop on every roll.
  const hop = spin.count === 0 ? undefined : spin.count % 2 ? 'a' : 'b';

  return (
    <div className={`die-stage ${state}`} aria-hidden="true">
      <div className={`die-hop ${hop ? `hop-${hop}` : ''}`}>
        <div className="die" style={{ transform }}>
          {[1, 2, 3, 4, 5, 6].map((n) => (
            <div key={n} className={`face face-${n}`}>
              {Array.from({ length: 9 }, (_, i) => (
                <span key={i} className={PIPS[n].includes(i) ? 'pip' : ''} />
              ))}
            </div>
          ))}
        </div>
      </div>
      <div className={`die-shadow ${hop ? `hop-${hop}` : ''}`} />
    </div>
  );
}
