import { ECONOMY, ITEM_SYSTEM, SHOP_ODDS } from '../data/constants.js';
import type { ItemId } from '../data/items.js';
import { getDefinition } from './UnitFactory.js';
import { createUnit, upgradeUnit, checkTriple, getSellPrice } from './UnitFactory.js';
import type { UnitPool } from './UnitPool.js';
import type { ShopSlot, UnitInstance } from '../types/index.js';
import { playerStore } from '../state/PlayerState.js';
import { shopStore } from '../state/ShopState.js';
import { benchStore } from '../state/BenchState.js';
import { boardStore } from '../state/BoardState.js';
import { eventBus } from '../core/EventBus.js';

/**
 * ShopManager handles shop rolling, buying, selling, rerolling, and XP purchasing.
 * It coordinates between the unit pool, player state, shop state, bench state,
 * and board state. Star upgrades are checked after every unit acquisition.
 */
export class ShopManager {
  private pool: UnitPool;
  private unitsById = new Map<string, UnitInstance>();

  constructor(pool: UnitPool) {
    this.pool = pool;
  }

  /**
   * Roll the shop: generate 5 unit offerings based on player level odds.
   * Uses two-step algorithm: pick cost tier from odds, then pick unit from pool.
   */
  rollShop(): void {
    const level = playerStore.getState().level;
    const odds = SHOP_ODDS[level];
    if (!odds) {
      throw new Error(`No shop odds for level ${level}`);
    }

    const offerings: (ShopSlot | null)[] = [];
    const usedIds = new Set<string>();

    for (let i = 0; i < ECONOMY.SHOP_SIZE; i++) {
      const slot = this.rollSingleSlot(odds, usedIds);
      offerings.push(slot);
    }

    shopStore.getState().setSlots(offerings);
    eventBus.emit('SHOP_REFRESHED', {});
  }

  /**
   * Roll a single shop slot. Picks a cost tier, then a random unit from the pool.
   * Prevents duplicate units within the same roll.
   */
  private rollSingleSlot(
    odds: number[],
    usedIds: Set<string>,
  ): ShopSlot | null {
    // Step 1: Pick cost tier based on level odds
    const roll = Math.random() * 100;
    let cumulative = 0;
    let tier = 1;
    for (let t = 0; t < odds.length; t++) {
      cumulative += odds[t]!;
      if (roll < cumulative) {
        tier = t + 1;
        break;
      }
    }

    // Step 2: Pick a random unit from that tier's available pool
    let available = this.pool
      .getAvailableByTier(tier)
      .filter((u) => !usedIds.has(u.id));

    // If selected tier is depleted, try adjacent tiers
    if (available.length === 0) {
      for (let offset = 1; offset <= 4; offset++) {
        for (const tryTier of [tier + offset, tier - offset]) {
          if (tryTier >= 1 && tryTier <= 5) {
            available = this.pool
              .getAvailableByTier(tryTier)
              .filter((u) => !usedIds.has(u.id));
            if (available.length > 0) break;
          }
        }
        if (available.length > 0) break;
      }
    }

    if (available.length === 0) {
      return null; // No units available at all
    }

    // Weighted random by remaining copies
    const totalCopies = available.reduce((sum, u) => sum + u.count, 0);
    let pick = Math.random() * totalCopies;
    for (const unit of available) {
      pick -= unit.count;
      if (pick <= 0) {
        usedIds.add(unit.id);
        const def = getDefinition(unit.id);
        return { defId: unit.id, cost: def.cost };
      }
    }

    // Fallback: pick first available
    const fallback = available[0]!;
    usedIds.add(fallback.id);
    const def = getDefinition(fallback.id);
    return { defId: fallback.id, cost: def.cost };
  }

  /**
   * Reroll the shop for 2 gold.
   * Returns false if the player can't afford it.
   */
  reroll(): boolean {
    if (!playerStore.getState().spendGold(ECONOMY.REROLL_COST)) {
      return false;
    }

    // Return current shop units to pool before rerolling
    this.returnShopToPool();
    this.rollShop();
    return true;
  }

  /**
   * Return current shop offerings back to the pool.
   * Called before rerolling or at round start.
   */
  private returnShopToPool(): void {
    // Offerings are not reserved from the pool in this implementation.
    // Copies are only taken when buyUnit succeeds.
  }

  /**
   * Buy a unit from the shop at the given slot index.
   * Validates gold, bench space, takes from pool, creates instance, checks star upgrade.
   * Returns the created unit or null if purchase failed.
   */
  buyUnit(slotIndex: number): UnitInstance | null {
    const shop = shopStore.getState();
    const slot = shop.slots[slotIndex];
    if (!slot) return null;

    // Check if player can afford it
    if (!playerStore.getState().spendGold(slot.cost)) {
      return null;
    }

    // Take from pool
    if (!this.pool.take(slot.defId)) {
      // Refund gold if pool is depleted
      playerStore.getState().addGold(slot.cost);
      return null;
    }

    // Create unit instance
    const unit = createUnit(slot.defId);
    this.unitsById.set(unit.id, unit);

    // Add to bench
    const benchIndex = benchStore.getState().addUnit(unit);
    if (benchIndex === -1) {
      // Bench full: refund gold and return to pool
      playerStore.getState().addGold(slot.cost);
      this.pool.return(slot.defId);
      this.unitsById.delete(unit.id);
      return null;
    }

    // Clear the shop slot
    shop.clearSlot(slotIndex);

    // Emit purchase event
    eventBus.emit('UNIT_PURCHASED', {
      unitId: unit.id,
      unitDefId: unit.defId,
    });

    // Check for star upgrade (triple) - newly created units are always 1-star
    this.checkAndApplyStarUpgrade(unit.defId, 1);

    return unit;
  }

  /**
   * Sell a unit by ID. Handles both bench and board units.
   * Returns pool copies, adds gold, and emits event.
   * Returns the sell price or 0 if unit not found.
   */
  sellUnit(unitId: string): number {
    const unit = this.unitsById.get(unitId);
    if (!unit) return 0;

    const onBoard = boardStore.getState().placements.some((p) => p.unitId === unitId);
    const removedFromBench = benchStore.getState().removeUnit(unitId);
    if (!onBoard && !removedFromBench) {
      return 0;
    }

    if (onBoard) {
      boardStore.getState().removeUnit(unitId);
      eventBus.emit('UNIT_REMOVED_FROM_BOARD', { unitId });
    }

    const sellPrice = getSellPrice(unit);
    const copiesReturned = unit.star === 1 ? 1 : unit.star === 2 ? 3 : 9;

    this.pool.return(unit.defId, copiesReturned);
    playerStore.getState().addGold(sellPrice);
    this.unitsById.delete(unitId);

    eventBus.emit('UNIT_SOLD', {
      unitId,
      unitDefId: unit.defId,
      refund: sellPrice,
    });

    return sellPrice;
  }

  /**
   * Sell a unit from the board. Requires the UnitInstance data
   * since board only stores placement info (unitId, unitType).
   */
  sellBoardUnit(unitId: string, unit: UnitInstance): number {
    this.unitsById.set(unitId, unit);
    return this.sellUnit(unitId);
  }

  /**
   * Buy 4 XP for 4 gold.
   * Returns false if the player can't afford it.
   */
  buyXP(): boolean {
    if (!playerStore.getState().spendGold(ECONOMY.XP_BUY_COST)) {
      return false;
    }
    playerStore.getState().addXP(ECONOMY.XP_BUY_AMOUNT);
    return true;
  }

  /**
   * Check for a star upgrade triple across bench AND board units.
   * If found, merges 3 units into a star+1 unit.
   */
  checkAndApplyStarUpgrade(
    defId: string,
    starLevel: 1 | 2,
  ): UnitInstance | null {
    const boardIds = new Set(
      boardStore.getState().placements.map((placement) => placement.unitId),
    );
    const benchUnits = benchStore.getState().getAllUnits();
    const benchIds = new Set(benchUnits.map((unit) => unit.id));

    const inPlayUnits = Array.from(this.unitsById.values()).filter(
      (unit) =>
        (boardIds.has(unit.id) || benchIds.has(unit.id)) &&
        unit.defId === defId &&
        unit.star === starLevel,
    );

    const triple = checkTriple(defId, starLevel, inPlayUnits);
    if (!triple) return null;

    const survivor = triple.find((unit) => boardIds.has(unit.id)) ?? triple[0]!;
    const consumed = triple.filter((unit) => unit.id !== survivor.id);
    const upgraded = this.enforceUnitItemLimit(upgradeUnit([survivor, ...consumed]));

    for (const consumedUnit of consumed) {
      const removedBenchUnit = benchStore.getState().removeUnit(consumedUnit.id);
      if (!removedBenchUnit && boardIds.has(consumedUnit.id)) {
        boardStore.getState().removeUnit(consumedUnit.id);
        eventBus.emit('UNIT_REMOVED_FROM_BOARD', { unitId: consumedUnit.id });
      }
      this.unitsById.delete(consumedUnit.id);
    }

    if (benchStore.getState().getUnit(survivor.id)) {
      benchStore.getState().replaceUnit(survivor.id, upgraded);
    }
    this.unitsById.set(upgraded.id, upgraded);

    // Emit star-up event
    eventBus.emit('UNIT_STARRED_UP', {
      unitId: upgraded.id,
      newStar: upgraded.star as 2 | 3,
    });

    // Recursively check for another triple (2-star -> 3-star)
    if (upgraded.star === 2) {
      this.checkAndApplyStarUpgrade(defId, 2);
    }

    return upgraded;
  }

  /**
   * Read-only lookup for a live unit instance by ID.
   * Used by combat setup to fetch current star level/stats.
   */
  getUnitInstance(unitId: string): UnitInstance | null {
    return this.unitsById.get(unitId) ?? null;
  }

  /**
   * Add an item to a unit if it has free item slots.
   * Returns false when unit is missing or already at item cap.
   */
  addItemToUnit(unitId: string, itemId: ItemId): boolean {
    const current = this.unitsById.get(unitId);
    if (!current) return false;
    if (current.items.length >= ITEM_SYSTEM.UNIT_ITEM_LIMIT) {
      return false;
    }

    const updated: UnitInstance = {
      ...current,
      items: [...current.items, itemId],
    };
    this.unitsById.set(unitId, updated);

    if (benchStore.getState().getUnit(unitId)) {
      benchStore.getState().replaceUnit(unitId, updated);
    }

    return true;
  }

  /**
   * Returns all currently owned units and their location for item UI.
   */
  getOwnedUnitsWithLocation(): Array<{
    unit: UnitInstance;
    location: 'board' | 'bench';
  }> {
    const boardIds = new Set(
      boardStore.getState().placements.map((placement) => placement.unitId),
    );
    const result: Array<{ unit: UnitInstance; location: 'board' | 'bench' }> = [];

    for (const unit of this.unitsById.values()) {
      result.push({
        unit,
        location: boardIds.has(unit.id) ? 'board' : 'bench',
      });
    }

    return result;
  }

  /**
   * Check if buying a unit with this defId would trigger a star upgrade.
   * Returns 0 if no upgrade, 2 if it would create a 2-star, 3 if it would cascade to 3-star.
   */
  wouldStarUp(defId: string): 0 | 2 | 3 {
    const boardIds = new Set(
      boardStore.getState().placements.map((p) => p.unitId),
    );
    const benchUnits = benchStore.getState().getAllUnits();
    const benchIds = new Set(benchUnits.map((u) => u.id));

    const owned = Array.from(this.unitsById.values()).filter(
      (u) => (boardIds.has(u.id) || benchIds.has(u.id)) && u.defId === defId,
    );

    const oneStars = owned.filter((u) => u.star === 1).length;
    const twoStars = owned.filter((u) => u.star === 2).length;

    // Buying adds a 1-star copy
    if (oneStars >= 2) {
      // Would form a 2-star. Check cascade to 3-star.
      if (twoStars >= 2) return 3;
      return 2;
    }
    return 0;
  }

  private enforceUnitItemLimit(unit: UnitInstance): UnitInstance {
    if (unit.items.length <= ITEM_SYSTEM.UNIT_ITEM_LIMIT) {
      return unit;
    }

    const kept = unit.items.slice(0, ITEM_SYSTEM.UNIT_ITEM_LIMIT);
    const overflow = unit.items.slice(ITEM_SYSTEM.UNIT_ITEM_LIMIT);
    for (const itemId of overflow) {
      eventBus.emit('ITEM_RETURNED_TO_BENCH', {
        unitId: unit.id,
        itemId,
      });
    }

    return {
      ...unit,
      items: kept,
    };
  }
}
