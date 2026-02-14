import mitt from 'mitt';
import type { ActiveTrait } from '../types/index.ts';

export type GameEvents = {
  UNIT_PURCHASED: { unitId: string; unitDefId: string };
  UNIT_SOLD: { unitId: string; unitDefId: string; refund: number };
  UNIT_PLACED: { unitId: string; hexQ: number; hexR: number };
  UNIT_REMOVED_FROM_BOARD: { unitId: string };
  UNIT_STARRED_UP: { unitId: string; newStar: 2 | 3 };
  GOLD_CHANGED: { gold: number; delta: number };
  LEVEL_UP: { level: number; boardSize: number };
  SHOP_REFRESHED: Record<string, never>;
  TRAITS_UPDATED: { activeTraits: ActiveTrait[] };
  ROUND_INCOME: { base: number; interest: number; streak: number; total: number };
};

export const eventBus = mitt<GameEvents>();
