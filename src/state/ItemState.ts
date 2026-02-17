import { createStore } from 'zustand/vanilla';
import { ITEM_SYSTEM } from '../data/constants.js';
import type { ItemId, ItemTier } from '../data/items.js';

export type ItemSource = 'debug' | 'pve' | 'combine' | 'overflow';

export interface ItemBenchEntry {
  instanceId: string;
  itemId: ItemId;
  tier: ItemTier;
  source: ItemSource;
}

export interface ItemStoreState {
  slots: (ItemBenchEntry | null)[];

  addItem: (item: ItemBenchEntry) => number;
  removeAt: (index: number) => ItemBenchEntry | null;
  setAt: (index: number, item: ItemBenchEntry | null) => void;
  swap: (a: number, b: number) => void;
  reset: () => void;
}

const createInitialSlots = (): (ItemBenchEntry | null)[] =>
  Array.from({ length: ITEM_SYSTEM.BENCH_SIZE }, () => null);

function isValidIndex(index: number): boolean {
  return index >= 0 && index < ITEM_SYSTEM.BENCH_SIZE;
}

export const itemStore = createStore<ItemStoreState>((set, get) => ({
  slots: createInitialSlots(),

  addItem: (item) => {
    const state = get();
    const emptyIndex = state.slots.findIndex((slot) => slot === null);
    if (emptyIndex === -1) return -1;

    const next = [...state.slots];
    next[emptyIndex] = item;
    set({ slots: next });
    return emptyIndex;
  },

  removeAt: (index) => {
    if (!isValidIndex(index)) return null;
    const state = get();
    const current = state.slots[index];
    if (!current) return null;

    const next = [...state.slots];
    next[index] = null;
    set({ slots: next });
    return current;
  },

  setAt: (index, item) => {
    if (!isValidIndex(index)) return;
    const state = get();
    const next = [...state.slots];
    next[index] = item;
    set({ slots: next });
  },

  swap: (a, b) => {
    if (!isValidIndex(a) || !isValidIndex(b) || a === b) return;
    const state = get();
    const next = [...state.slots];
    const first = next[a] ?? null;
    const second = next[b] ?? null;
    next[a] = second;
    next[b] = first;
    set({ slots: next });
  },

  reset: () => set({ slots: createInitialSlots() }),
}));
