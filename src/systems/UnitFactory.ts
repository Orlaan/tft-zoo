import { UNIT_DEFINITIONS } from '../data/units.ts';
import type { UnitDefinition } from '../data/units.ts';
import { STAR_MULTIPLIERS } from '../data/constants.ts';
import type { UnitInstance } from '../types/index.ts';

/** Look up a unit definition by its ID. Throws if not found. */
export function getDefinition(defId: string): UnitDefinition {
  const def = UNIT_DEFINITIONS.find((d) => d.id === defId);
  if (!def) {
    throw new Error(`Unknown unit definition: ${defId}`);
  }
  return def;
}

/** Create a 1-star unit instance from a definition ID. */
export function createUnit(defId: string): UnitInstance {
  const def = getDefinition(defId);
  return {
    id: crypto.randomUUID(),
    defId: def.id,
    star: 1,
    currentStats: {
      hp: def.baseStats.hp,
      attack: def.baseStats.attack,
      attackSpeed: def.baseStats.attackSpeed,
      range: def.baseStats.range,
      mana: def.baseStats.mana,
      armor: def.baseStats.armor,
      magicResist: def.baseStats.magicResist,
    },
    items: [],
  };
}

/**
 * Upgrade 3 units of the same defId and star level into a star+1 unit.
 * The first unit in the array is the "survivor" (keeps position and items).
 * Items from the other two units are transferred.
 */
export function upgradeUnit(units: UnitInstance[]): UnitInstance {
  if (units.length !== 3) {
    throw new Error(`Upgrade requires exactly 3 units, got ${units.length}`);
  }

  const defId = units[0]!.defId;
  const star = units[0]!.star;

  for (const u of units) {
    if (u.defId !== defId) {
      throw new Error(`All units must have the same defId. Expected ${defId}, got ${u.defId}`);
    }
    if (u.star !== star) {
      throw new Error(`All units must have the same star level. Expected ${star}, got ${u.star}`);
    }
  }

  if (star >= 3) {
    throw new Error('Cannot upgrade beyond 3-star');
  }

  const newStar = (star + 1) as 1 | 2 | 3;
  const def = getDefinition(defId);
  const multiplier = STAR_MULTIPLIERS[newStar];

  // Collect items from all 3 units (survivor keeps its items, gains others')
  const allItems: UnitInstance['items'] = [];
  for (const u of units) {
    allItems.push(...u.items);
  }

  return {
    id: units[0]!.id, // Keep the survivor's ID
    defId,
    star: newStar,
    currentStats: {
      hp: Math.round(def.baseStats.hp * multiplier.hp),
      attack: Math.round(def.baseStats.attack * multiplier.attack),
      attackSpeed: def.baseStats.attackSpeed,
      range: def.baseStats.range,
      mana: def.baseStats.mana,
      armor: def.baseStats.armor,
      magicResist: def.baseStats.magicResist,
    },
    items: allItems,
  };
}

/**
 * Check if there are 3 units of the same defId and star level.
 * Returns the 3 matching units or null if no triple found.
 */
export function checkTriple(
  defId: string,
  starLevel: 1 | 2,
  allUnits: UnitInstance[],
): UnitInstance[] | null {
  const matching = allUnits.filter(
    (u) => u.defId === defId && u.star === starLevel,
  );
  if (matching.length >= 3) {
    return matching.slice(0, 3);
  }
  return null;
}

/**
 * Get the sell price for a unit.
 * - 1-star: full buy price
 * - 2-star: total buy value minus 1
 * - 3-star: total buy value minus 3
 */
export function getSellPrice(unit: UnitInstance): number {
  const def = getDefinition(unit.defId);
  switch (unit.star) {
    case 1:
      return def.cost;
    case 2:
      return def.cost * 3 - 1;
    case 3:
      return def.cost * 9 - 3;
  }
}
