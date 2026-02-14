import { createStore } from 'zustand/vanilla';
import type { ShopSlot } from '../types/index.js';
import { ECONOMY } from '../data/constants.js';

export interface ShopStoreState {
  slots: (ShopSlot | null)[];
  locked: boolean;

  setSlots: (slots: (ShopSlot | null)[]) => void;
  clearSlot: (index: number) => void;
  setLocked: (locked: boolean) => void;
  reset: () => void;
}

const createInitialSlots = (): (ShopSlot | null)[] =>
  Array.from({ length: ECONOMY.SHOP_SIZE }, () => null);

export const shopStore = createStore<ShopStoreState>((set) => ({
  slots: createInitialSlots(),
  locked: false,

  setSlots: (slots) => set({ slots }),

  clearSlot: (index) =>
    set((state) => {
      const newSlots = [...state.slots];
      newSlots[index] = null;
      return { slots: newSlots };
    }),

  setLocked: (locked) => set({ locked }),

  reset: () => set({ slots: createInitialSlots(), locked: false }),
}));
