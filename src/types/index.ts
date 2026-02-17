import type { ItemId } from '../data/items.ts';

export interface HexCoord {
  q: number;
  r: number;
}

export interface WorldPos {
  x: number;
  z: number;
}

export interface UnitPlacement {
  unitId: string;
  unitType: string;
  hexQ: number;
  hexR: number;
}

export interface UnitInstance {
  id: string;
  defId: string;
  star: 1 | 2 | 3;
  currentStats: {
    hp: number;
    attack: number;
    attackSpeed: number;
    range: number;
    mana: number;
    armor: number;
    magicResist: number;
  };
  items: ItemId[];
}

export interface ShopSlot {
  defId: string;
  cost: number;
}

export interface ActiveTrait {
  traitId: string;
  count: number;
  tier: number;
  nextThreshold: number | null;
  bonuses: import('../data/traits.ts').TraitBonus[];
}

export type {
  CombatDamageEntry,
  CombatEvent,
  CombatHexCoord,
  CombatHpDamage,
  CombatResolveResult,
  CombatRuntimeUnit,
  CombatTeamId,
  CombatTimedMultiplier,
  CombatUnitSeed,
  CombatUnitStats,
  CombatUnitStatus,
  CombatWinner,
  ResolveCombatConfig,
  ResolveCombatInput,
} from './combat.js';
