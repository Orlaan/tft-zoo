import { createStore } from 'zustand/vanilla';
import type { UnitPlacement } from '../types/index.js';

export interface BoardStoreState {
  placements: UnitPlacement[];
  selectedUnitId: string | null;
  isDragging: boolean;

  placeUnit: (unitId: string, unitType: string, q: number, r: number) => void;
  moveUnit: (unitId: string, toQ: number, toR: number) => void;
  removeUnit: (unitId: string) => void;
  swapUnits: (unitIdA: string, unitIdB: string) => void;
  selectUnit: (unitId: string | null) => void;
  setDragging: (dragging: boolean) => void;
  getUnitAtHex: (q: number, r: number) => UnitPlacement | undefined;
}

export const boardStore = createStore<BoardStoreState>((set, get) => ({
  placements: [],
  selectedUnitId: null,
  isDragging: false,

  placeUnit: (unitId, unitType, q, r) =>
    set((state) => ({
      placements: [...state.placements, { unitId, unitType, hexQ: q, hexR: r }],
    })),

  moveUnit: (unitId, toQ, toR) =>
    set((state) => ({
      placements: state.placements.map((p) =>
        p.unitId === unitId ? { ...p, hexQ: toQ, hexR: toR } : p,
      ),
    })),

  removeUnit: (unitId) =>
    set((state) => ({
      placements: state.placements.filter((p) => p.unitId !== unitId),
    })),

  swapUnits: (unitIdA, unitIdB) =>
    set((state) => {
      const a = state.placements.find((p) => p.unitId === unitIdA);
      const b = state.placements.find((p) => p.unitId === unitIdB);
      if (!a || !b) return state;
      return {
        placements: state.placements.map((p) => {
          if (p.unitId === unitIdA) return { ...p, hexQ: b.hexQ, hexR: b.hexR };
          if (p.unitId === unitIdB) return { ...p, hexQ: a.hexQ, hexR: a.hexR };
          return p;
        }),
      };
    }),

  selectUnit: (unitId) => set({ selectedUnitId: unitId }),
  setDragging: (dragging) => set({ isDragging: dragging }),
  getUnitAtHex: (q, r) =>
    get().placements.find((p) => p.hexQ === q && p.hexR === r),
}));
