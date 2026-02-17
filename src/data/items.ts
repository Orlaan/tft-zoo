import type { CombatUnitStats } from '../types/combat.js';

export type ItemComponentId =
  | 'claw'
  | 'shell'
  | 'feather'
  | 'fang'
  | 'scale'
  | 'horn';

export type CompletedItemId =
  | 'guardian_claws'
  | 'gale_talon'
  | 'blood_fang'
  | 'mana_claw'
  | 'long_talon'
  | 'wind_shell'
  | 'thorn_shell'
  | 'tide_shell'
  | 'bastion_horn'
  | 'predator_plume'
  | 'sage_wing'
  | 'longstride_plume'
  | 'hex_fang'
  | 'execution_horn'
  | 'oracle_horn';

export type ItemId = ItemComponentId | CompletedItemId;
export type ItemTier = 'component' | 'completed';

export interface ItemStatBonuses {
  hp?: number;
  attack?: number;
  attackSpeed?: number;
  range?: number;
  mana?: number;
  armor?: number;
  magicResist?: number;
}

export interface ItemDefinition {
  id: ItemId;
  tier: ItemTier;
  name: string;
  shortLabel: string;
  description: string;
  stats: ItemStatBonuses;
  recipe?: readonly [ItemComponentId, ItemComponentId];
  effectKey?: string;
}

type ComponentItemDefinition = ItemDefinition & {
  id: ItemComponentId;
  tier: 'component';
  recipe?: undefined;
};

type CompletedItemDefinition = ItemDefinition & {
  id: CompletedItemId;
  tier: 'completed';
  recipe: readonly [ItemComponentId, ItemComponentId];
};

export const ITEM_COMPONENT_DEFINITIONS: Record<
  ItemComponentId,
  ComponentItemDefinition
> = {
  claw: {
    id: 'claw',
    tier: 'component',
    name: 'Claw',
    shortLabel: 'CL',
    description: '+12 attack.',
    stats: { attack: 12 },
  },
  shell: {
    id: 'shell',
    tier: 'component',
    name: 'Shell',
    shortLabel: 'SH',
    description: '+120 HP.',
    stats: { hp: 120 },
  },
  feather: {
    id: 'feather',
    tier: 'component',
    name: 'Feather',
    shortLabel: 'FE',
    description: '+0.15 attack speed.',
    stats: { attackSpeed: 0.15 },
  },
  fang: {
    id: 'fang',
    tier: 'component',
    name: 'Fang',
    shortLabel: 'FA',
    description: '+8 attack and +10 mana.',
    stats: { attack: 8, mana: 10 },
  },
  scale: {
    id: 'scale',
    tier: 'component',
    name: 'Scale',
    shortLabel: 'SC',
    description: '+20 mana.',
    stats: { mana: 20 },
  },
  horn: {
    id: 'horn',
    tier: 'component',
    name: 'Horn',
    shortLabel: 'HO',
    description: '+1 range.',
    stats: { range: 1 },
  },
};

export const COMPLETED_ITEM_DEFINITIONS: Record<
  CompletedItemId,
  CompletedItemDefinition
> = {
  guardian_claws: {
    id: 'guardian_claws',
    tier: 'completed',
    name: 'Guardian Claws',
    shortLabel: 'GC',
    description: 'Durable attack blend.',
    recipe: ['claw', 'shell'],
    stats: { attack: 20, hp: 180 },
  },
  gale_talon: {
    id: 'gale_talon',
    tier: 'completed',
    name: 'Gale Talon',
    shortLabel: 'GT',
    description: 'Fast striking talon.',
    recipe: ['claw', 'feather'],
    stats: { attack: 18, attackSpeed: 0.28 },
  },
  blood_fang: {
    id: 'blood_fang',
    tier: 'completed',
    name: 'Blood Fang',
    shortLabel: 'BF',
    description: 'Aggressive attack spike.',
    recipe: ['claw', 'fang'],
    stats: { attack: 28, mana: 15 },
    effectKey: 'lifesteal-lite',
  },
  mana_claw: {
    id: 'mana_claw',
    tier: 'completed',
    name: 'Mana Claw',
    shortLabel: 'MC',
    description: 'Damage plus fast casts.',
    recipe: ['claw', 'scale'],
    stats: { attack: 18, mana: 30 },
  },
  long_talon: {
    id: 'long_talon',
    tier: 'completed',
    name: 'Long Talon',
    shortLabel: 'LT',
    description: 'Reach and damage.',
    recipe: ['claw', 'horn'],
    stats: { attack: 18, range: 1 },
  },
  wind_shell: {
    id: 'wind_shell',
    tier: 'completed',
    name: 'Wind Shell',
    shortLabel: 'WS',
    description: 'Tanky with tempo.',
    recipe: ['shell', 'feather'],
    stats: { hp: 220, attackSpeed: 0.2 },
  },
  thorn_shell: {
    id: 'thorn_shell',
    tier: 'completed',
    name: 'Thorn Shell',
    shortLabel: 'TS',
    description: 'Durability with threat.',
    recipe: ['shell', 'fang'],
    stats: { hp: 240, attack: 14 },
    effectKey: 'thorns-lite',
  },
  tide_shell: {
    id: 'tide_shell',
    tier: 'completed',
    name: 'Tide Shell',
    shortLabel: 'TI',
    description: 'Frontline mana anchor.',
    recipe: ['shell', 'scale'],
    stats: { hp: 220, mana: 35 },
  },
  bastion_horn: {
    id: 'bastion_horn',
    tier: 'completed',
    name: 'Bastion Horn',
    shortLabel: 'BH',
    description: 'Tank with extended range.',
    recipe: ['shell', 'horn'],
    stats: { hp: 200, range: 1 },
  },
  predator_plume: {
    id: 'predator_plume',
    tier: 'completed',
    name: 'Predator Plume',
    shortLabel: 'PP',
    description: 'Quick finisher profile.',
    recipe: ['feather', 'fang'],
    stats: { attack: 16, attackSpeed: 0.3 },
  },
  sage_wing: {
    id: 'sage_wing',
    tier: 'completed',
    name: 'Sage Wing',
    shortLabel: 'SW',
    description: 'Faster casts over time.',
    recipe: ['feather', 'scale'],
    stats: { attackSpeed: 0.26, mana: 32 },
  },
  longstride_plume: {
    id: 'longstride_plume',
    tier: 'completed',
    name: 'Longstride Plume',
    shortLabel: 'LP',
    description: 'Kiting profile.',
    recipe: ['feather', 'horn'],
    stats: { attackSpeed: 0.24, range: 1 },
  },
  hex_fang: {
    id: 'hex_fang',
    tier: 'completed',
    name: 'Hex Fang',
    shortLabel: 'HF',
    description: 'Burst with mana edge.',
    recipe: ['fang', 'scale'],
    stats: { attack: 22, mana: 28 },
  },
  execution_horn: {
    id: 'execution_horn',
    tier: 'completed',
    name: 'Execution Horn',
    shortLabel: 'EH',
    description: 'Range and finishing damage.',
    recipe: ['fang', 'horn'],
    stats: { attack: 22, range: 1, mana: 12 },
  },
  oracle_horn: {
    id: 'oracle_horn',
    tier: 'completed',
    name: 'Oracle Horn',
    shortLabel: 'OH',
    description: 'Caster range amplifier.',
    recipe: ['scale', 'horn'],
    stats: { mana: 42, range: 1 },
  },
};

const ALL_DEFINITIONS: Record<ItemId, ItemDefinition> = {
  ...ITEM_COMPONENT_DEFINITIONS,
  ...COMPLETED_ITEM_DEFINITIONS,
};

const RECIPE_LOOKUP = new Map<string, CompletedItemId>();
for (const definition of Object.values(COMPLETED_ITEM_DEFINITIONS)) {
  const key = recipeKey(definition.recipe[0], definition.recipe[1]);
  RECIPE_LOOKUP.set(key, definition.id);
}

export const ITEM_COMPONENT_IDS = Object.keys(
  ITEM_COMPONENT_DEFINITIONS,
) as ItemComponentId[];
export const COMPLETED_ITEM_IDS = Object.keys(
  COMPLETED_ITEM_DEFINITIONS,
) as CompletedItemId[];

export function recipeKey(
  a: ItemComponentId,
  b: ItemComponentId,
): string {
  return a < b ? `${a}+${b}` : `${b}+${a}`;
}

export function getRecipeResult(
  a: ItemComponentId,
  b: ItemComponentId,
): CompletedItemId | null {
  return RECIPE_LOOKUP.get(recipeKey(a, b)) ?? null;
}

export function getItemDefinition(itemId: string): ItemDefinition | null {
  const definition = ALL_DEFINITIONS[itemId as ItemId];
  return definition ?? null;
}

export function applyItemStatBonuses(
  baseStats: CombatUnitStats,
  itemIds: readonly string[],
): CombatUnitStats {
  let hp = baseStats.hp;
  let attack = baseStats.attack;
  let attackSpeed = baseStats.attackSpeed;
  let range = baseStats.range;
  let mana = baseStats.mana;
  let armor = baseStats.armor;
  let magicResist = baseStats.magicResist;

  for (const itemId of itemIds) {
    const definition = getItemDefinition(itemId);
    if (!definition) continue;

    hp += definition.stats.hp ?? 0;
    attack += definition.stats.attack ?? 0;
    attackSpeed += definition.stats.attackSpeed ?? 0;
    range += definition.stats.range ?? 0;
    mana += definition.stats.mana ?? 0;
    armor += definition.stats.armor ?? 0;
    magicResist += definition.stats.magicResist ?? 0;
  }

  return {
    hp: Math.max(1, Math.round(hp)),
    attack: Math.max(1, Math.round(attack)),
    attackSpeed: Math.max(0.2, Number(attackSpeed.toFixed(3))),
    range: Math.max(1, Math.round(range)),
    mana: Math.max(0, Math.round(mana)),
    armor: Math.max(0, Math.round(armor)),
    magicResist: Math.max(0, Math.round(magicResist)),
  };
}
