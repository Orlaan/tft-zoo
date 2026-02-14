import { createStore } from 'zustand/vanilla';
import type { UnitInstance } from '../types/index.js';
import { ECONOMY } from '../data/constants.js';

export interface BenchStoreState {
  units: (UnitInstance | null)[];

  addUnit: (unit: UnitInstance) => number;
  removeUnit: (unitId: string) => UnitInstance | null;
  getUnit: (unitId: string) => UnitInstance | null;
  getAllUnits: () => UnitInstance[];
  replaceUnit: (unitId: string, newUnit: UnitInstance) => void;
  reset: () => void;
}

const createInitialSlots = (): (UnitInstance | null)[] =>
  Array.from({ length: ECONOMY.BENCH_SIZE }, () => null);

export const benchStore = createStore<BenchStoreState>((set, get) => ({
  units: createInitialSlots(),

  addUnit: (unit) => {
    const state = get();
    const emptyIndex = state.units.findIndex((slot) => slot === null);
    if (emptyIndex === -1) return -1;

    const newUnits = [...state.units];
    newUnits[emptyIndex] = unit;
    set({ units: newUnits });
    return emptyIndex;
  },

  removeUnit: (unitId) => {
    const state = get();
    const index = state.units.findIndex((u) => u !== null && u.id === unitId);
    if (index === -1) return null;

    const unit = state.units[index]!;
    const newUnits = [...state.units];
    newUnits[index] = null;
    set({ units: newUnits });
    return unit;
  },

  getUnit: (unitId) => {
    const state = get();
    return state.units.find((u) => u !== null && u.id === unitId) ?? null;
  },

  getAllUnits: () => {
    const state = get();
    return state.units.filter((u): u is UnitInstance => u !== null);
  },

  replaceUnit: (unitId, newUnit) => {
    const state = get();
    const index = state.units.findIndex((u) => u !== null && u.id === unitId);
    if (index === -1) return;

    const newUnits = [...state.units];
    newUnits[index] = newUnit;
    set({ units: newUnits });
  },

  reset: () => set({ units: createInitialSlots() }),
}));
