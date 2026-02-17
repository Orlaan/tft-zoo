import mitt from 'mitt';
import type { ActiveTrait } from '../types/index.ts';
import type { CombatResolveResult } from '../types/combat.js';
import type {
  ItemComponentId,
  ItemId,
  ItemTier,
  CompletedItemId,
} from '../data/items.js';
import type { ItemSource } from '../state/ItemState.js';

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
  ITEM_ADDED_TO_BENCH: {
    itemId: ItemId;
    tier: ItemTier;
    slotIndex: number;
    source: ItemSource;
  };
  ITEM_COMBINED: {
    slotA: number;
    slotB: number;
    componentA: ItemComponentId;
    componentB: ItemComponentId;
    resultItemId: CompletedItemId;
    resultSlot: number;
  };
  ITEM_EQUIPPED: { unitId: string; itemId: ItemId; fromSlot: number };
  ITEM_RETURNED_TO_BENCH: { unitId: string; itemId: ItemId };
  COMBAT_STARTED: { stage: number; seed: number; unitCount: number };
  COMBAT_ENDED: {
    stage: number;
    nextStage: number;
    seed: number;
    result: CombatResolveResult;
    remainingHp: number;
  };
  PLAYER_ELIMINATED: { stage: number; remainingHp: number };
};

export const eventBus = mitt<GameEvents>();
