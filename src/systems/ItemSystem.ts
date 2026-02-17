import { ITEM_SYSTEM } from '../data/constants.js';
import {
  ITEM_COMPONENT_DEFINITIONS,
  ITEM_COMPONENT_IDS,
  getItemDefinition,
  getRecipeResult,
  type ItemComponentId,
  type ItemId,
} from '../data/items.js';
import { eventBus } from '../core/EventBus.js';
import {
  itemStore,
  type ItemBenchEntry,
  type ItemSource,
} from '../state/ItemState.js';
import type { ShopManager } from './ShopManager.js';
import { getDefinition } from './UnitFactory.js';

export interface ItemUnitTarget {
  unitId: string;
  label: string;
  itemCount: number;
  maxItems: number;
  location: 'board' | 'bench';
}

export class ItemSystem {
  private shopManager: ShopManager;

  constructor(shopManager: ShopManager) {
    this.shopManager = shopManager;
  }

  /**
   * Add a specific component to the item bench.
   * Returns false when the item bench is full.
   */
  grantComponent(
    componentId: ItemComponentId,
    source: ItemSource = 'debug',
  ): boolean {
    return this.addItemToBench(componentId, source);
  }

  addItemToBench(itemId: ItemId, source: ItemSource = 'debug'): boolean {
    const definition = getItemDefinition(itemId);
    if (!definition) return false;

    const entry = this.createEntry(itemId, source);
    const slotIndex = itemStore.getState().addItem(entry);
    if (slotIndex === -1) return false;

    eventBus.emit('ITEM_ADDED_TO_BENCH', {
      itemId,
      tier: definition.tier,
      slotIndex,
      source,
    });
    return true;
  }

  /**
   * Combine two selected component slots into one completed item.
   * Invalid recipes keep both components in place.
   */
  combineSlots(a: number, b: number): ItemId | null {
    if (a === b) return null;
    const state = itemStore.getState();
    const first = state.slots[a];
    const second = state.slots[b];
    if (!first || !second) return null;

    const firstDef = getItemDefinition(first.itemId);
    const secondDef = getItemDefinition(second.itemId);
    if (!firstDef || !secondDef) return null;
    if (firstDef.tier !== 'component' || secondDef.tier !== 'component') {
      return null;
    }

    const result = getRecipeResult(
      first.itemId as ItemComponentId,
      second.itemId as ItemComponentId,
    );
    if (!result) return null;

    const low = Math.min(a, b);
    const high = Math.max(a, b);
    const resultEntry = this.createEntry(result, 'combine');

    state.setAt(low, resultEntry);
    state.setAt(high, null);

    eventBus.emit('ITEM_COMBINED', {
      slotA: a,
      slotB: b,
      componentA: first.itemId as ItemComponentId,
      componentB: second.itemId as ItemComponentId,
      resultItemId: result,
      resultSlot: low,
    });

    return result;
  }

  equipFromSlot(slotIndex: number, unitId: string): boolean {
    const state = itemStore.getState();
    const entry = state.slots[slotIndex];
    if (!entry) return false;

    const equipped = this.shopManager.addItemToUnit(unitId, entry.itemId);
    if (!equipped) return false;

    state.removeAt(slotIndex);
    eventBus.emit('ITEM_EQUIPPED', {
      unitId,
      itemId: entry.itemId,
      fromSlot: slotIndex,
    });
    return true;
  }

  getUnitTargets(): ItemUnitTarget[] {
    return this.shopManager
      .getOwnedUnitsWithLocation()
      .map(({ unit, location }) => ({
        unitId: unit.id,
        label: `${getDefinition(unit.defId).name} ${'*'.repeat(unit.star)}`,
        itemCount: unit.items.length,
        maxItems: ITEM_SYSTEM.UNIT_ITEM_LIMIT,
        location,
      }))
      .sort((a, b) => a.label.localeCompare(b.label));
  }

  /**
   * Build an offer of random simple components (no duplicates).
   */
  createSimpleOffer(optionCount = 3): ItemComponentId[] {
    const pool = [...ITEM_COMPONENT_IDS];
    for (let i = pool.length - 1; i > 0; i--) {
      const swapIndex = Math.floor(Math.random() * (i + 1));
      const current = pool[i];
      pool[i] = pool[swapIndex]!;
      pool[swapIndex] = current!;
    }

    const safeCount = Math.max(1, Math.min(optionCount, pool.length));
    return pool.slice(0, safeCount);
  }

  private createEntry(itemId: ItemId, source: ItemSource): ItemBenchEntry {
    const definition = getItemDefinition(itemId);
    if (!definition) {
      throw new Error(`Unknown item id: ${itemId}`);
    }

    return {
      instanceId: crypto.randomUUID(),
      itemId,
      tier: definition.tier,
      source,
    };
  }
}

export function isKnownComponentId(value: string): value is ItemComponentId {
  return value in ITEM_COMPONENT_DEFINITIONS;
}
