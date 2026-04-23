import { useEffect, useState } from 'react';
import { useGame } from '@/game/store';
import { CoinIcon } from './CoinIcon';

const ROOM_NAMES: Record<string, string> = {
  lab: 'Sci-fi Lab',
  cozy: 'Cozy Den',
  neon: 'Cyberpunk Loft',
  mystic: 'Mystic Library',
  space: 'Space Station',
};

export function TopBar() {
  const coins = useGame((s) => s.coins);
  const totalPomodoros = useGame((s) => s.totalPomodoros);
  const currentRoom = useGame((s) => s.currentRoom);
  const [bounce, setBounce] = useState(0);

  useEffect(() => {
    const onCoins = () => setBounce((n) => n + 1);
    window.addEventListener('pp:coins', onCoins);
    window.addEventListener('pp:phase-ended', onCoins);
    return () => {
      window.removeEventListener('pp:coins', onCoins);
      window.removeEventListener('pp:phase-ended', onCoins);
    };
  }, []);

  return (
    <header className="flex items-center justify-between gap-4 px-4 py-3 border-b border-lab-line bg-lab-panel/60 backdrop-blur">
      <div className="flex items-center gap-3">
        <span className="text-lab-accent font-bold tracking-widest">PIXEL</span>
        <span className="text-lab-text font-bold tracking-widest">POMODORO</span>
        <span className="hidden sm:inline text-lab-muted text-xs">
          — {ROOM_NAMES[currentRoom] ?? currentRoom}
        </span>
      </div>
      <div className="flex items-center gap-4">
        <span className="text-xs text-lab-muted hidden sm:inline">
          {totalPomodoros} completed
        </span>
        <div
          key={bounce}
          className="flex items-center gap-2 px-3 py-1.5 border border-lab-line rounded bg-lab-bg animate-coinBounce"
          aria-live="polite"
        >
          <CoinIcon size={16} />
          <span className="font-bold text-lab-coin tabular-nums">{coins}</span>
        </div>
      </div>
    </header>
  );
}
