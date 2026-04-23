export type Rarity = 'common' | 'rare' | 'epic' | 'legendary';
export type Theme = 'lab' | 'cozy' | 'neon' | 'mystic' | 'space';
export type TimerPhase = 'focus' | 'shortBreak' | 'longBreak';

export type Item = {
  id: string;
  name: string;
  price: number;
  rarity: Rarity;
  themes: Theme[];
  footprint: { w: number; h: number };
  description: string;
};

export type PlacedItem = {
  id: string;
  itemId: string;
  tileX: number;
  tileY: number;
};

export type Task = {
  id: string;
  text: string;
  reward: number;
  done: boolean;
  createdAt: number;
};

export type Settings = {
  focusLen: number;
  shortBreakLen: number;
  longBreakLen: number;
  autoAdvance: boolean;
  soundEnabled: boolean;
  notificationsEnabled: boolean;
};

export type TimerState = {
  running: boolean;
  phase: TimerPhase;
  remainingSec: number;
  cycle: number;
  sessionStartedAt: number | null;
};

export type GameState = {
  coins: number;
  totalPomodoros: number;
  lifetimeFocusMinutes: number;
  currentRoom: Theme;
  unlockedRooms: Theme[];
  inventory: Record<string, number>;
  placed: Record<Theme, PlacedItem[]>;
  tasks: Task[];
  settings: Settings;
  timer: TimerState;
};
