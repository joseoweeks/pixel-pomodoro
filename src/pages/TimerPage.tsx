import { useEffect, useMemo } from 'react';
import { useGame } from '@/game/store';
import type { TimerPhase } from '@/game/types';

const PHASE_LABEL: Record<TimerPhase, string> = {
  focus: 'FOCUS',
  shortBreak: 'SHORT BREAK',
  longBreak: 'LONG BREAK',
};

const PHASE_COLOR: Record<TimerPhase, string> = {
  focus: 'text-lab-accent',
  shortBreak: 'text-lab-coin',
  longBreak: 'text-lab-accent2',
};

export function TimerPage() {
  const timer = useGame((s) => s.timer);
  const settings = useGame((s) => s.settings);
  const start = useGame((s) => s.startTimer);
  const pause = useGame((s) => s.pauseTimer);
  const reset = useGame((s) => s.resetTimer);
  const skip = useGame((s) => s.skipPhase);
  const setSetting = useGame((s) => s.setSetting);

  const mins = Math.floor(Math.max(0, timer.remainingSec) / 60);
  const secs = Math.floor(Math.max(0, timer.remainingSec) % 60);

  const totalSec = useMemo(() => {
    if (timer.phase === 'focus') return settings.focusLen * 60;
    if (timer.phase === 'shortBreak') return settings.shortBreakLen * 60;
    return settings.longBreakLen * 60;
  }, [timer.phase, settings]);
  const pct = Math.max(0, Math.min(1, timer.remainingSec / totalSec));

  // Spacebar to start/pause
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const tgt = e.target as HTMLElement | null;
      if (tgt && ['INPUT', 'TEXTAREA'].includes(tgt.tagName)) return;
      if (e.code === 'Space') {
        e.preventDefault();
        if (timer.running) pause();
        else start();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [timer.running, start, pause]);

  const label = PHASE_LABEL[timer.phase];
  const color = PHASE_COLOR[timer.phase];

  const cycleInBlock = (timer.cycle % 4);
  const completed = timer.cycle;

  return (
    <div className="flex flex-col items-center gap-6 p-6 max-w-xl mx-auto w-full">
      <div className="pp-panel w-full p-6 flex flex-col items-center gap-4">
        <div className="flex items-center gap-2 text-xs tracking-widest">
          <span className={`pp-chip border border-lab-line ${color} bg-lab-bg`}>{label}</span>
          <span className="pp-chip border border-lab-line text-lab-muted bg-lab-bg">
            Cycle {completed + (timer.phase === 'focus' ? 1 : 0)} · {cycleInBlock}/4 to long break
          </span>
        </div>

        <div
          className={`font-mono font-bold tabular-nums text-[96px] leading-none ${color}`}
          aria-live="polite"
          aria-label={`${label} ${mins} minutes ${secs} seconds remaining`}
        >
          {String(mins).padStart(2, '0')}:{String(secs).padStart(2, '0')}
        </div>

        <div className="w-full h-2 bg-lab-bg rounded overflow-hidden border border-lab-line">
          <div
            className={`h-full transition-[width] duration-500 ${
              timer.phase === 'focus' ? 'bg-lab-accent' : 'bg-lab-accent2'
            }`}
            style={{ width: `${(1 - pct) * 100}%` }}
          />
        </div>

        <div className="flex flex-wrap gap-2 justify-center pt-2">
          {!timer.running ? (
            <button className="pp-btn pp-btn-primary" onClick={start} aria-label="Start timer">
              ▶ Start
            </button>
          ) : (
            <button className="pp-btn" onClick={pause} aria-label="Pause timer">
              ❚❚ Pause
            </button>
          )}
          <button className="pp-btn" onClick={reset} aria-label="Reset timer">
            Reset
          </button>
          <button className="pp-btn" onClick={skip} aria-label="Skip to next phase">
            Skip →
          </button>
        </div>

        <p className="text-xs text-lab-muted text-center">
          Earn <span className="text-lab-coin font-bold">{settings.focusLen}</span> coins per focus
          session · <span className="text-lab-coin font-bold">+25</span> bonus every 4th.
          Press <kbd className="font-mono px-1 bg-lab-bg border border-lab-line rounded">space</kbd>{' '}
          to start/pause.
        </p>
      </div>

      <div className="pp-panel w-full p-4">
        <h3 className="text-xs uppercase tracking-widest text-lab-muted mb-3">Settings</h3>
        <div className="grid grid-cols-3 gap-3 text-sm">
          <DurationInput
            label="Focus"
            value={settings.focusLen}
            min={5}
            max={90}
            onChange={(v) => setSetting('focusLen', v)}
          />
          <DurationInput
            label="Short break"
            value={settings.shortBreakLen}
            min={1}
            max={30}
            onChange={(v) => setSetting('shortBreakLen', v)}
          />
          <DurationInput
            label="Long break"
            value={settings.longBreakLen}
            min={15}
            max={45}
            onChange={(v) => setSetting('longBreakLen', v)}
          />
        </div>
        <label className="flex items-center gap-2 mt-4 text-sm text-lab-muted">
          <input
            type="checkbox"
            checked={settings.autoAdvance}
            onChange={(e) => setSetting('autoAdvance', e.target.checked)}
          />
          Auto-advance to next phase
        </label>
      </div>
    </div>
  );
}

function DurationInput({
  label,
  value,
  min,
  max,
  onChange,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  onChange: (v: number) => void;
}) {
  return (
    <label className="flex flex-col gap-1">
      <span className="text-xs text-lab-muted uppercase">{label}</span>
      <div className="flex items-center gap-1">
        <input
          type="number"
          min={min}
          max={max}
          value={value}
          onChange={(e) => {
            const n = Number(e.target.value);
            if (!Number.isFinite(n)) return;
            onChange(Math.max(min, Math.min(max, Math.floor(n))));
          }}
          className="w-full bg-lab-bg border border-lab-line rounded px-2 py-1 text-lab-text tabular-nums"
        />
        <span className="text-xs text-lab-muted">min</span>
      </div>
    </label>
  );
}
