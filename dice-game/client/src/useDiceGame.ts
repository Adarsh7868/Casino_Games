import { useEffect, useRef, useState } from 'react';
import { ApiError, api, setPlayerId } from './api';
import type { Bet, Direction, GameConfig, RevealedSeed, Seed, Stats } from './types';

export const ROLL_MS = 800; // how long the die tumbles and the marker slides to the result

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
const newRequestId = () => crypto.randomUUID?.() ?? Math.random().toString(36).slice(2) + Date.now();

export function useDiceGame() {
  const [config, setConfig] = useState<GameConfig | null>(null);
  const [balance, setBalance] = useState(0);
  const [seed, setSeed] = useState<Seed | null>(null);
  const [previousSeed, setPreviousSeed] = useState<RevealedSeed | null>(null);
  const [stats, setStats] = useState<Stats | null>(null);
  const [bets, setBets] = useState<Bet[]>([]);
  const [lastBet, setLastBet] = useState<Bet | null>(null);
  const [landed, setLanded] = useState(false);
  const [rolling, setRolling] = useState(false);
  const [error, setError] = useState('');
  const [loadError, setLoadError] = useState('');
  const started = useRef(false);

  async function startSession(id: string | null) {
    const session = await api.session(id);
    localStorage.setItem('playerId', session.playerId);
    setPlayerId(session.playerId);
    setBalance(session.balanceCents);
    setSeed(session.seed);
    setPreviousSeed(session.previousSeed);
    setStats(session.stats);
    setBets((await api.bets()).bets);
  }

  useEffect(() => {
    if (started.current) return; // StrictMode runs effects twice in dev
    started.current = true;
    Promise.all([api.config(), startSession(localStorage.getItem('playerId'))])
      .then(([cfg]) => setConfig(cfg))
      .catch((err) => setLoadError(err.message));
  }, []);

  async function handleError(err: unknown) {
    if (err instanceof ApiError && err.code === 'SESSION_EXPIRED') {
      // The server keeps players in memory, so a restart forgets us.
      try {
        await startSession(null);
        setLastBet(null);
        setError('The server restarted, so you got a new demo balance.');
      } catch {
        setError('Could not reach the server');
      }
    } else {
      setError(err instanceof Error ? err.message : 'Something went wrong');
    }
  }

  async function roll(betCents: number, direction: Direction, target: number) {
    setRolling(true);
    setError('');
    try {
      const res = await api.placeBet({ requestId: newRequestId(), betCents, direction, target });
      setLanded(false);
      setLastBet(res.bet);
      await wait(ROLL_MS); // let the marker slide before showing win/lose
      setLanded(true);
      setBalance(res.balanceCents);
      setSeed(res.seed);
      setStats(res.stats);
      setBets((prev) => [res.bet, ...prev].slice(0, 100));
    } catch (err) {
      await handleError(err);
    } finally {
      setRolling(false);
    }
  }

  async function rotateSeeds(clientSeed: string) {
    try {
      const res = await api.rotateSeeds(clientSeed);
      setPreviousSeed(res.previousSeed);
      setSeed(res.seed);
      // bets made with the old seeds can be verified now
      setBets((prev) =>
        prev.map((b) =>
          b.serverSeedHash === res.previousSeed.serverSeedHash ? { ...b, serverSeed: res.previousSeed.serverSeed } : b,
        ),
      );
    } catch (err) {
      await handleError(err);
    }
  }

  async function refill() {
    try {
      setBalance((await api.refill()).balanceCents);
    } catch (err) {
      await handleError(err);
    }
  }

  return {
    config,
    balance,
    seed,
    previousSeed,
    stats,
    bets,
    lastBet,
    landed,
    rolling,
    error,
    loadError,
    roll,
    rotateSeeds,
    refill,
  };
}
