import { createStore } from 'zustand/vanilla';
import { ECONOMY, XP_TABLE, BOARD_SIZE_BY_LEVEL } from '../data/constants.ts';
import { eventBus } from '../core/EventBus.ts';

export interface PlayerStoreState {
  gold: number;
  xp: number;
  level: number;
  hp: number;
  winStreak: number;
  lossStreak: number;
  boardSizeLimit: number;

  addGold: (amount: number) => void;
  spendGold: (amount: number) => boolean;
  addXP: (amount: number) => void;
  setHP: (hp: number) => void;
  recordWin: () => void;
  recordLoss: () => void;
  reset: () => void;
}

const initialState = {
  gold: ECONOMY.STARTING_GOLD,
  xp: 0,
  level: ECONOMY.STARTING_LEVEL,
  hp: ECONOMY.STARTING_HP,
  winStreak: 0,
  lossStreak: 0,
  boardSizeLimit: BOARD_SIZE_BY_LEVEL[ECONOMY.STARTING_LEVEL] ?? 1,
};

export const playerStore = createStore<PlayerStoreState>((set, get) => ({
  ...initialState,

  addGold: (amount) => {
    const prev = get().gold;
    const next = prev + amount;
    set({ gold: next });
    eventBus.emit('GOLD_CHANGED', { gold: next, delta: amount });
  },

  spendGold: (amount) => {
    const state = get();
    if (state.gold < amount) return false;
    const next = state.gold - amount;
    set({ gold: next });
    eventBus.emit('GOLD_CHANGED', { gold: next, delta: -amount });
    return true;
  },

  addXP: (amount) => {
    const state = get();
    let xp = state.xp + amount;
    let level = state.level;

    // Check for level-ups (can level up multiple times from one XP grant)
    while (level < 9) {
      const threshold = XP_TABLE[level + 1];
      if (threshold !== undefined && xp >= threshold) {
        level++;
      } else {
        break;
      }
    }

    const boardSizeLimit = BOARD_SIZE_BY_LEVEL[level] ?? level;
    set({ xp, level, boardSizeLimit });

    if (level > state.level) {
      eventBus.emit('LEVEL_UP', { level, boardSize: boardSizeLimit });
    }
  },

  setHP: (hp) => {
    set({ hp: Math.max(0, hp) });
  },

  recordWin: () => {
    set((s) => ({ winStreak: s.winStreak + 1, lossStreak: 0 }));
  },

  recordLoss: () => {
    set((s) => ({ lossStreak: s.lossStreak + 1, winStreak: 0 }));
  },

  reset: () => {
    set(initialState);
  },
}));
