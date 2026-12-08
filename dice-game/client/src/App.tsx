import { useState } from 'react';
import { BetHistory } from './components/BetHistory';
import { BetPanel } from './components/BetPanel';
import { DiceBoard } from './components/DiceBoard';
import { FairnessTab } from './components/FairnessTab';
import { StatsTab } from './components/StatsTab';
import { VerifyModal } from './components/VerifyModal';
import { randomSeed } from './fairness';
import type { Direction } from './types';
import { useDiceGame } from './useDiceGame';
import { money, multiplierHundredths, targetFor, winCountFor } from './utils';

type Tab = 'bets' | 'fairness' | 'stats';

export default function App() {
  const game = useDiceGame();
  const [amount, setAmount] = useState('1.00');
  const [direction, setDirection] = useState<Direction>('under');
  const [target, setTarget] = useState(50);
  const [tab, setTab] = useState<Tab>('bets');
  const [verifyId, setVerifyId] = useState<string | null>(null);

  const { config, seed, stats } = game;

  if (game.loadError) {
    return (
      <div className="center">
        <p>Could not connect to the server ({game.loadError}). Is it running?</p>
        <button className="btn" onClick={() => location.reload()}>
          Try again
        </button>
      </div>
    );
  }
  if (!config || !seed || !stats) return <div className="center muted">Loading...</div>;

  const winCount = winCountFor(direction, target);
  const mult = multiplierHundredths(winCount, config.houseEdgeBps);
  const betCents = /^\d+(\.\d{1,2})?$/.test(amount) ? Math.round(Number(amount) * 100) : NaN;
  const profitCents = Math.floor((betCents * mult) / 100) - betCents;

  let problem = '';
  if (Number.isNaN(betCents)) problem = 'Enter a valid amount';
  else if (betCents < config.minBetCents) problem = `Minimum bet is ${money(config.minBetCents)}`;
  else if (betCents > config.maxBetCents) problem = `Maximum bet is ${money(config.maxBetCents)}`;
  else if (profitCents > config.maxProfitCents) problem = `Max profit per bet is ${money(config.maxProfitCents)}`;
  else if (betCents > game.balance) problem = 'Not enough balance';

  // slider range for the current direction
  const { min, max } = config.winCount;
  const minTarget = direction === 'under' ? min : 100 - max;
  const maxTarget = direction === 'under' ? max : 100 - min;

  function flip() {
    const next = direction === 'under' ? 'over' : 'under';
    setDirection(next);
    setTarget(targetFor(next, winCount)); // same win chance on the other side
  }

  const verifyBet = game.bets.find((b) => b.id === verifyId);

  return (
    <div className="app">
      <header className="header">
        <h1>🎲 Fair Dice</h1>
        <div className="balance">
          Balance: <strong>{money(game.balance)}</strong>
          {game.balance < config.startingBalanceCents && (
            <button className="link" onClick={game.refill}>
              Refill
            </button>
          )}
        </div>
      </header>

      <main className="top">
        <BetPanel
          amount={amount}
          onAmount={setAmount}
          betCents={betCents}
          minBetCents={config.minBetCents}
          profitCents={profitCents}
          houseEdgeBps={config.houseEdgeBps}
          problem={problem}
          error={game.error}
          rolling={game.rolling}
          onRoll={() => game.roll(betCents, direction, target)}
        />
        <DiceBoard
          direction={direction}
          target={target}
          minTarget={minTarget}
          maxTarget={maxTarget}
          multiplier={mult / 100}
          winChance={winCount / 101}
          lastBet={game.lastBet}
          landed={game.landed}
          onTarget={setTarget}
          onFlip={flip}
        />
      </main>

      <section className="panel">
        <nav className="tabs">
          <button className={tab === 'bets' ? 'active' : ''} onClick={() => setTab('bets')}>
            My bets
          </button>
          <button className={tab === 'fairness' ? 'active' : ''} onClick={() => setTab('fairness')}>
            Fairness
          </button>
          <button className={tab === 'stats' ? 'active' : ''} onClick={() => setTab('stats')}>
            Stats
          </button>
        </nav>

        {tab === 'bets' && <BetHistory bets={game.bets} onVerify={setVerifyId} />}
        {tab === 'fairness' && <FairnessTab seed={seed} previousSeed={game.previousSeed} onRotate={game.rotateSeeds} />}
        {tab === 'stats' && (
          <StatsTab
            stats={stats}
            bets={game.bets}
            houseEdgeBps={config.houseEdgeBps}
            multiplier={mult / 100}
            winChance={winCount / 101}
          />
        )}
      </section>

      {verifyBet && (
        <VerifyModal
          bet={verifyBet}
          onClose={() => setVerifyId(null)}
          onRotate={() => game.rotateSeeds(randomSeed())}
        />
      )}
    </div>
  );
}
