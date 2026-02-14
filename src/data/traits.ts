export interface TraitBonus {
  stat: string;
  type: 'flat' | 'percent';
  value: number;
}

export interface TraitThreshold {
  count: number;
  bonuses: TraitBonus[];
  label: string;
}

export interface TraitDefinition {
  id: string;
  name: string;
  axis: 'habitat' | 'species';
  description: string;
  thresholds: TraitThreshold[];
}

export const TRAIT_DEFINITIONS: TraitDefinition[] = [
  // --- HABITATS ---
  {
    id: 'savanna',
    name: 'Savanna',
    axis: 'habitat',
    description: 'Savanna units gain bonus HP',
    thresholds: [
      { count: 2, label: 'Bronze', bonuses: [{ stat: 'hp', type: 'percent', value: 15 }] },
      { count: 4, label: 'Silver', bonuses: [{ stat: 'hp', type: 'percent', value: 30 }] },
      { count: 6, label: 'Gold', bonuses: [{ stat: 'hp', type: 'percent', value: 50 }] },
    ],
  },
  {
    id: 'jungle',
    name: 'Jungle',
    axis: 'habitat',
    description: 'Jungle units gain bonus attack speed',
    thresholds: [
      { count: 2, label: 'Bronze', bonuses: [{ stat: 'attackSpeed', type: 'percent', value: 15 }] },
      { count: 4, label: 'Silver', bonuses: [{ stat: 'attackSpeed', type: 'percent', value: 30 }] },
      { count: 6, label: 'Gold', bonuses: [{ stat: 'attackSpeed', type: 'percent', value: 50 }] },
    ],
  },
  {
    id: 'ocean',
    name: 'Ocean',
    axis: 'habitat',
    description: 'Ocean units gain mana at combat start',
    thresholds: [
      { count: 2, label: 'Bronze', bonuses: [{ stat: 'mana', type: 'flat', value: 15 }] },
      { count: 4, label: 'Silver', bonuses: [{ stat: 'mana', type: 'flat', value: 30 }] },
      { count: 6, label: 'Gold', bonuses: [{ stat: 'mana', type: 'flat', value: 50 }] },
    ],
  },
  {
    id: 'arctic',
    name: 'Arctic',
    axis: 'habitat',
    description: 'Arctic units gain damage reduction',
    thresholds: [
      { count: 2, label: 'Bronze', bonuses: [{ stat: 'damageReduction', type: 'flat', value: 10 }] },
      { count: 4, label: 'Silver', bonuses: [{ stat: 'damageReduction', type: 'flat', value: 25 }] },
      { count: 6, label: 'Gold', bonuses: [{ stat: 'damageReduction', type: 'flat', value: 40 }] },
    ],
  },
  // --- SPECIES ---
  {
    id: 'predator',
    name: 'Predator',
    axis: 'species',
    description: 'Predators gain bonus attack damage',
    thresholds: [
      { count: 2, label: 'Bronze', bonuses: [{ stat: 'attack', type: 'percent', value: 10 }] },
      { count: 4, label: 'Silver', bonuses: [{ stat: 'attack', type: 'percent', value: 25 }] },
      { count: 6, label: 'Gold', bonuses: [{ stat: 'attack', type: 'percent', value: 45 }] },
    ],
  },
  {
    id: 'herbivore',
    name: 'Herbivore',
    axis: 'species',
    description: 'Herbivores regenerate HP over time in combat',
    thresholds: [
      { count: 2, label: 'Bronze', bonuses: [{ stat: 'hpRegen', type: 'flat', value: 2 }] },
      { count: 4, label: 'Silver', bonuses: [{ stat: 'hpRegen', type: 'flat', value: 5 }] },
      { count: 6, label: 'Gold', bonuses: [{ stat: 'hpRegen', type: 'flat', value: 10 }] },
    ],
  },
  {
    id: 'bird',
    name: 'Bird',
    axis: 'species',
    description: 'Birds gain bonus attack range',
    thresholds: [
      { count: 2, label: 'Bronze', bonuses: [{ stat: 'range', type: 'flat', value: 1 }] },
      { count: 4, label: 'Silver', bonuses: [{ stat: 'range', type: 'flat', value: 2 }] },
    ],
  },
  {
    id: 'reptile',
    name: 'Reptile',
    axis: 'species',
    description: 'Reptiles gain bonus armor and magic resist',
    thresholds: [
      { count: 2, label: 'Bronze', bonuses: [{ stat: 'armor', type: 'flat', value: 20 }] },
      { count: 4, label: 'Silver', bonuses: [{ stat: 'armor', type: 'flat', value: 40 }] },
      { count: 6, label: 'Gold', bonuses: [{ stat: 'armor', type: 'flat', value: 70 }] },
    ],
  },
];
