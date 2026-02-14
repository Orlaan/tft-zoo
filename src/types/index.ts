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
  };
  items: string[];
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
