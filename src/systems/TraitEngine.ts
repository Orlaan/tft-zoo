import { TRAIT_DEFINITIONS } from '../data/traits.js';
import { UNIT_DEFINITIONS } from '../data/units.js';
import type { ActiveTrait } from '../types/index.js';

interface BoardUnitRef {
  defId: string;
}

const UNIT_BY_ID = new Map(UNIT_DEFINITIONS.map((unit) => [unit.id, unit]));
const TRAIT_BY_ID = new Map(TRAIT_DEFINITIONS.map((trait) => [trait.id, trait]));

/**
 * Recalculate traits from scratch based on current board units.
 * Only units currently on the board count toward synergies.
 */
export function calculateTraits(boardUnits: BoardUnitRef[]): ActiveTrait[] {
  const traitCounts = new Map<string, number>();

  for (const boardUnit of boardUnits) {
    const definition = UNIT_BY_ID.get(boardUnit.defId);
    if (!definition) {
      continue;
    }

    for (const traitId of definition.traits) {
      traitCounts.set(traitId, (traitCounts.get(traitId) ?? 0) + 1);
    }
  }

  const activeTraits: ActiveTrait[] = [];

  for (const [traitId, count] of traitCounts) {
    const definition = TRAIT_BY_ID.get(traitId);
    if (!definition) {
      continue;
    }

    let tier = 0;
    for (let i = definition.thresholds.length - 1; i >= 0; i--) {
      if (count >= definition.thresholds[i]!.count) {
        tier = i + 1;
        break;
      }
    }

    const nextThreshold =
      tier === 0
        ? (definition.thresholds[0]?.count ?? null)
        : (definition.thresholds[tier]?.count ?? null);

    const bonuses = tier > 0 ? definition.thresholds[tier - 1]!.bonuses : [];

    activeTraits.push({
      traitId,
      count,
      tier,
      nextThreshold,
      bonuses,
    });
  }

  activeTraits.sort((a, b) => {
    const aIsActive = a.tier > 0 ? 1 : 0;
    const bIsActive = b.tier > 0 ? 1 : 0;
    if (aIsActive !== bIsActive) {
      return bIsActive - aIsActive;
    }

    if (a.tier !== b.tier) {
      return b.tier - a.tier;
    }

    if (a.count !== b.count) {
      return b.count - a.count;
    }

    return a.traitId.localeCompare(b.traitId);
  });

  return activeTraits;
}
