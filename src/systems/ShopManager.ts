import { ECONOMY, SHOP_ODDS } from '../data/constants.js';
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
    const slots = shopStore.getState().slots;
    for (const slot of slots) {
      if (slot) {
        // Shop offerings are "reserved" from the pool during roll via display only,
        // they were never taken from the pool. No need to return them.
        // NOTE: In our implementation, shop offerings are just references,
        // the pool.take() happens on buy. So no return needed here.
      }
    }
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

    // Add to bench
    const benchIndex = benchStore.getState().addUnit(unit);
    if (benchIndex === -1) {
      // Bench full: refund gold and return to pool
      playerStore.getState().addGold(slot.cost);
      this.pool.return(slot.defId);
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
    // Try to find unit on bench first
    let unit = benchStore.getState().getUnit(unitId);
    let location: 'bench' | 'board' = 'bench';

    if (!unit) {
      // Check board placements
      const placement = boardStore
        .getState()
        .placements.find((p) => p.unitId === unitId);
      if (!placement) return 0;

      // For board units, we need to find the unit instance.
      // Board only stores unitId/unitType, not the full UnitInstance.
      // We need the unit data from a lookup. For now, we create a minimal instance
      // from the placement info to calculate sell price.
      // NOTE: In a full implementation, we'd have a unit registry.
      // For now, sell board units at base cost (1-star assumed).
      location = 'board';
    }

    if (location === 'bench' && unit) {
      const sellPrice = getSellPrice(unit);
      const copiesReturned = unit.star === 1 ? 1 : unit.star === 2 ? 3 : 9;

      // Remove from bench
      benchStore.getState().removeUnit(unitId);

      // Return copies to pool
      this.pool.return(unit.defId, copiesReturned);

      // Add gold
      playerStore.getState().addGold(sellPrice);

      // Emit event
      eventBus.emit('UNIT_SOLD', {
        unitId,
        unitDefId: unit.defId,
        refund: sellPrice,
      });

      return sellPrice;
    }

    return 0;
  }

  /**
   * Sell a unit from the board. Requires the UnitInstance data
   * since board only stores placement info (unitId, unitType).
   */
  sellBoardUnit(unitId: string, unit: UnitInstance): number {
    const sellPrice = getSellPrice(unit);
    const copiesReturned = unit.star === 1 ? 1 : unit.star === 2 ? 3 : 9;

    // Remove from board state
    boardStore.getState().removeUnit(unitId);

    // Return copies to pool
    this.pool.return(unit.defId, copiesReturned);

    // Add gold
    playerStore.getState().addGold(sellPrice);

    // Emit events
    eventBus.emit('UNIT_REMOVED_FROM_BOARD', { unitId });
    eventBus.emit('UNIT_SOLD', {
      unitId,
      unitDefId: unit.defId,
      refund: sellPrice,
    });

    return sellPrice;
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
    // Gather all units from bench and board with matching defId and star
    const benchUnits = benchStore.getState().getAllUnits();

    // Board only stores placements (unitId, unitType), not full instances.
    // For star upgrade tracking, we need to track unit instances separately.
    // We'll check bench-only for now, since units are always purchased to bench first.
    // Board units would need a unit registry (tracked via unitId -> UnitInstance map).
    // This will be enhanced when board placement is wired up.

    const triple = checkTriple(defId, starLevel, benchUnits);
    if (!triple) return null;

    // Perform upgrade
    const upgraded = upgradeUnit(triple);

    // The survivor (first unit, triple[0]) stays in its bench slot
    // Remove the other 2 units from bench
    const survivorId = triple[0]!.id;
    for (let i = 1; i < 3; i++) {
      benchStore.getState().removeUnit(triple[i]!.id);
    }

    // Replace the survivor with the upgraded version
    benchStore.getState().replaceUnit(survivorId, upgraded);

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
}
