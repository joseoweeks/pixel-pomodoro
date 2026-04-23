import { useEffect, useRef } from 'react';
import { useGame } from './store';

// A single global driver that advances the timer in real wall-clock seconds,
// independent of tab focus (uses timestamps). Mount once at the app root.
export function useTimerDriver() {
  const running = useGame((s) => s.timer.running);
  const tick = useGame((s) => s.tickTimer);
  const lastTs = useRef<number | null>(null);

  useEffect(() => {
    if (!running) {
      lastTs.current = null;
      return;
    }

    let raf = 0;
    let cancelled = false;

    const step = () => {
      if (cancelled) return;
      const now = performance.now();
      if (lastTs.current == null) {
        lastTs.current = now;
      } else {
        const delta = (now - lastTs.current) / 1000;
        if (delta >= 0.25) {
          tick(delta);
          lastTs.current = now;
        }
      }
      raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);

    const onVis = () => {
      // When tab regains focus, snap remaining using real time.
      if (document.visibilityState === 'visible') {
        const now = performance.now();
        if (lastTs.current != null) {
          const delta = (now - lastTs.current) / 1000;
          if (delta > 0) {
            tick(delta);
            lastTs.current = now;
          }
        }
      }
    };
    document.addEventListener('visibilitychange', onVis);

    return () => {
      cancelled = true;
      cancelAnimationFrame(raf);
      document.removeEventListener('visibilitychange', onVis);
    };
  }, [running, tick]);
}
