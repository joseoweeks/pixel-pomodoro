import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { GameState, PlacedItem, Theme, TimerPhase } from './types';
import { getItem } from './catalog';

const DEFAULT_FOCUS = 25;
const DEFAULT_SHORT = 5;
const DEFAULT_LONG = 15;

const INITIAL_PLACED: Record<Theme, PlacedItem[]> = {
  lab: [],
  cozy: [],
  neon: [],
  mystic: [],
  space: [],
};

type Actions = {
  // timer
  startTimer: () => void;
  pauseTimer: () => void;
  resetTimer: () => void;
  skipPhase: () => void;
  tickTimer: (deltaSec: number) => void;
  // shop/inventory
  buyItem: (itemId: string) => { ok: boolean; reason?: string };
  placeItem: (itemId: string, tileX: number, tileY: number) => { ok: boolean; reason?: string };
  removePlaced: (placedId: string) => void;
  // coins
  addCoins: (amount: number) => void;
  // util
  resetAll: () => void;
  setSetting: <K extends keyof GameState['settings']>(key: K, value: GameState['settings'][K]) => void;
};

const INITIAL_STATE: GameState = {
  coins: 0,
  totalPomodoros: 0,
  lifetimeFocusMinutes: 0,
  currentRoom: 'lab',
  unlockedRooms: ['lab'],
  inventory: {},
  placed: INITIAL_PLACED,
  tasks: [],
  settings: {
    focusLen: DEFAULT_FOCUS,
    shortBreakLen: DEFAULT_SHORT,
    longBreakLen: DEFAULT_LONG,
    autoAdvance: false,
    soundEnabled: true,
    notificationsEnabled: false,
  },
  timer: {
    running: false,
    phase: 'focus',
    remainingSec: DEFAULT_FOCUS * 60,
    cycle: 0,
    sessionStartedAt: null,
  },
};

function nextPhase(phase: TimerPhase, cycle: number): { phase: TimerPhase; cycle: number } {
  if (phase === 'focus') {
    const nextCycle = cycle + 1;
    const isLong = nextCycle % 4 === 0;
    return { phase: isLong ? 'longBreak' : 'shortBreak', cycle: nextCycle };
  }
  return { phase: 'focus', cycle };
}

function phaseDurationSec(
  phase: TimerPhase,
  settings: GameState['settings'],
): number {
  if (phase === 'focus') return settings.focusLen * 60;
  if (phase === 'shortBreak') return settings.shortBreakLen * 60;
  return settings.longBreakLen * 60;
}

function id(): string {
  return Math.random().toString(36).slice(2, 10);
}

export const useGame = create<GameState & Actions>()(
  persist(
    (set, get) => ({
      ...INITIAL_STATE,

      startTimer: () => {
        const t = get().timer;
        if (t.running) return;
        set({
          timer: {
            ...t,
            running: true,
            sessionStartedAt: t.sessionStartedAt ?? Date.now(),
          },
        });
      },
      pauseTimer: () => {
        const t = get().timer;
        if (!t.running) return;
        set({ timer: { ...t, running: false } });
      },
      resetTimer: () => {
        const { timer, settings } = get();
        set({
          timer: {
            running: false,
            phase: timer.phase,
            remainingSec: phaseDurationSec(timer.phase, settings),
            cycle: timer.cycle,
            sessionStartedAt: null,
          },
        });
      },
      skipPhase: () => {
        const { timer, settings } = get();
        const { phase, cycle } = nextPhase(timer.phase, timer.cycle);
        set({
          timer: {
            running: false,
            phase,
            remainingSec: phaseDurationSec(phase, settings),
            cycle,
            sessionStartedAt: null,
          },
        });
      },

      tickTimer: (deltaSec) => {
        const state = get();
        const t = state.timer;
        if (!t.running) return;
        const newRemaining = t.remainingSec - deltaSec;
        if (newRemaining > 0) {
          set({ timer: { ...t, remainingSec: newRemaining } });
          return;
        }
        // Phase ended.
        const wasFocus = t.phase === 'focus';
        const { phase: np, cycle: nc } = nextPhase(t.phase, t.cycle);
        const focusMinutes = wasFocus ? state.settings.focusLen : 0;
        const cycleBonus = wasFocus && nc % 4 === 0 ? 25 : 0;
        const earnedCoins = focusMinutes + cycleBonus;

        set({
          coins: state.coins + earnedCoins,
          totalPomodoros: state.totalPomodoros + (wasFocus ? 1 : 0),
          lifetimeFocusMinutes: state.lifetimeFocusMinutes + focusMinutes,
          timer: {
            running: state.settings.autoAdvance,
            phase: np,
            remainingSec: phaseDurationSec(np, state.settings),
            cycle: nc,
            sessionStartedAt: state.settings.autoAdvance ? Date.now() : null,
          },
        });

        // Fire a custom event so UI layers can play SFX / toasts without coupling to the store.
        if (typeof window !== 'undefined') {
          window.dispatchEvent(
            new CustomEvent('pp:phase-ended', {
              detail: { fromPhase: t.phase, toPhase: np, coinsEarned: earnedCoins },
            }),
          );
        }
      },

      buyItem: (itemId) => {
        const item = getItem(itemId);
        if (!item) return { ok: false, reason: 'Unknown item' };
        const state = get();
        if (state.coins < item.price) return { ok: false, reason: 'Not enough coins' };
        set({
          coins: state.coins - item.price,
          inventory: {
            ...state.inventory,
            [itemId]: (state.inventory[itemId] ?? 0) + 1,
          },
        });
        if (typeof window !== 'undefined') {
          window.dispatchEvent(new CustomEvent('pp:bought', { detail: { itemId } }));
        }
        return { ok: true };
      },

      placeItem: (itemId, tileX, tileY) => {
        const state = get();
        const owned = state.inventory[itemId] ?? 0;
        if (owned <= 0) return { ok: false, reason: 'None in inventory' };
        const room = state.currentRoom;
        const existing = state.placed[room] ?? [];
        // Reject if already an item on this tile (1x1 only in phase 1).
        if (existing.some((p) => p.tileX === tileX && p.tileY === tileY)) {
          return { ok: false, reason: 'Tile occupied' };
        }
        const placed: PlacedItem = { id: id(), itemId, tileX, tileY };
        set({
          inventory: { ...state.inventory, [itemId]: owned - 1 },
          placed: {
            ...state.placed,
            [room]: [...existing, placed],
          },
        });
        if (typeof window !== 'undefined') {
          window.dispatchEvent(new CustomEvent('pp:placed', { detail: { itemId, tileX, tileY } }));
        }
        return { ok: true };
      },

      removePlaced: (placedId) => {
        const state = get();
        const room = state.currentRoom;
        const existing = state.placed[room] ?? [];
        const target = existing.find((p) => p.id === placedId);
        if (!target) return;
        set({
          inventory: {
            ...state.inventory,
            [target.itemId]: (state.inventory[target.itemId] ?? 0) + 1,
          },
          placed: {
            ...state.placed,
            [room]: existing.filter((p) => p.id !== placedId),
          },
        });
      },

      addCoins: (amount) => {
        set({ coins: Math.max(0, get().coins + amount) });
        if (amount > 0 && typeof window !== 'undefined') {
          window.dispatchEvent(new CustomEvent('pp:coins', { detail: { amount } }));
        }
      },

      resetAll: () => {
        set({ ...INITIAL_STATE, placed: { lab: [], cozy: [], neon: [], mystic: [], space: [] } });
      },

      setSetting: (key, value) => {
        const s = get().settings;
        const nextSettings = { ...s, [key]: value };
        const t = get().timer;
        // If timer is paused and setting changed a duration, re-sync remaining to new phase length.
        let nextTimer = t;
        if (!t.running) {
          const dur =
            t.phase === 'focus'
              ? nextSettings.focusLen * 60
              : t.phase === 'shortBreak'
                ? nextSettings.shortBreakLen * 60
                : nextSettings.longBreakLen * 60;
          nextTimer = { ...t, remainingSec: dur };
        }
        set({ settings: nextSettings, timer: nextTimer });
      },
    }),
    {
      name: 'pixel-pomodoro@v1',
      version: 1,
      partialize: (s) => ({
        coins: s.coins,
        totalPomodoros: s.totalPomodoros,
        lifetimeFocusMinutes: s.lifetimeFocusMinutes,
        currentRoom: s.currentRoom,
        unlockedRooms: s.unlockedRooms,
        inventory: s.inventory,
        placed: s.placed,
        tasks: s.tasks,
        settings: s.settings,
        timer: { ...s.timer, running: false, sessionStartedAt: null },
      }),
    },
  ),
);
