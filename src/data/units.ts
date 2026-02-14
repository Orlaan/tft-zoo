export interface UnitDefinition {
  id: string;
  name: string;
  cost: 1 | 2 | 3 | 4 | 5;
  traits: [string, string];
  baseStats: {
    hp: number;
    attack: number;
    attackSpeed: number;
    range: number;
    mana: number;
  };
  ability: {
    name: string;
    description: string;
    effect: string;
    params: Record<string, number>;
  };
}

// Stat formula baseline: tier N -> HP = 400 + (N-1)*150, attack = 40 + (N-1)*15
// Adjustments: tanks +20% HP, assassins +20% attack, ranged get lower HP but range 2-4
// Attack speed: melee (range 1) 0.6-0.8, ranged (range 2+) 0.5-0.7
// Mana: 40-100

export const UNIT_DEFINITIONS: UnitDefinition[] = [
  // =====================
  // TIER 1 (cost 1) - 5 units
  // Base: HP ~400, Attack ~40
  // =====================
  {
    id: 'rabbit',
    name: 'Rabbit',
    cost: 1,
    traits: ['savanna', 'herbivore'],
    baseStats: { hp: 400, attack: 40, attackSpeed: 0.75, range: 1, mana: 50 },
    ability: {
      name: 'Burrow',
      description: 'Digs underground briefly, dodging the next attack',
      effect: 'DODGE_NEXT',
      params: { duration: 1.5 },
    },
  },
  {
    id: 'parrot',
    name: 'Parrot',
    cost: 1,
    traits: ['jungle', 'bird'],
    baseStats: { hp: 350, attack: 45, attackSpeed: 0.65, range: 3, mana: 60 },
    ability: {
      name: 'Screech',
      description: 'Lets out a piercing screech that reduces nearby enemies attack',
      effect: 'AOE_DEBUFF',
      params: { radius: 2, attackReduction: 10, duration: 3 },
    },
  },
  {
    id: 'crab',
    name: 'Crab',
    cost: 1,
    traits: ['ocean', 'reptile'],
    baseStats: { hp: 480, attack: 35, attackSpeed: 0.6, range: 1, mana: 60 },
    ability: {
      name: 'Shell Guard',
      description: 'Hardens shell, gaining temporary armor',
      effect: 'SELF_BUFF',
      params: { armor: 30, duration: 4 },
    },
  },
  {
    id: 'lemming',
    name: 'Lemming',
    cost: 1,
    traits: ['arctic', 'herbivore'],
    baseStats: { hp: 420, attack: 38, attackSpeed: 0.7, range: 1, mana: 40 },
    ability: {
      name: 'Stampede',
      description: 'Charges forward, dealing damage to enemies in a line',
      effect: 'LINE_DAMAGE',
      params: { damage: 80, length: 3 },
    },
  },
  {
    id: 'gecko',
    name: 'Gecko',
    cost: 1,
    traits: ['jungle', 'reptile'],
    baseStats: { hp: 440, attack: 42, attackSpeed: 0.7, range: 1, mana: 50 },
    ability: {
      name: 'Camouflage',
      description: 'Becomes untargetable briefly, then strikes with bonus damage',
      effect: 'STEALTH_STRIKE',
      params: { duration: 1, bonusDamage: 60 },
    },
  },

  // =====================
  // TIER 2 (cost 2) - 4 units
  // Base: HP ~550, Attack ~55
  // =====================
  {
    id: 'hyena',
    name: 'Hyena',
    cost: 2,
    traits: ['savanna', 'predator'],
    baseStats: { hp: 550, attack: 60, attackSpeed: 0.75, range: 1, mana: 60 },
    ability: {
      name: 'Pack Tactics',
      description: 'Gains attack speed for each nearby ally',
      effect: 'SELF_BUFF_PER_ALLY',
      params: { radius: 2, attackSpeedPerAlly: 0.1, duration: 5 },
    },
  },
  {
    id: 'monkey',
    name: 'Monkey',
    cost: 2,
    traits: ['jungle', 'herbivore'],
    baseStats: { hp: 580, attack: 50, attackSpeed: 0.7, range: 1, mana: 50 },
    ability: {
      name: 'Banana Toss',
      description: 'Throws a banana at the farthest enemy, stunning them',
      effect: 'RANGED_STUN',
      params: { damage: 100, stunDuration: 1.5 },
    },
  },
  {
    id: 'pelican',
    name: 'Pelican',
    cost: 2,
    traits: ['ocean', 'bird'],
    baseStats: { hp: 480, attack: 55, attackSpeed: 0.6, range: 3, mana: 70 },
    ability: {
      name: 'Fish Bomb',
      description: 'Drops a fish on a target area, dealing splash damage',
      effect: 'AOE_DAMAGE',
      params: { radius: 1, damage: 120 },
    },
  },
  {
    id: 'penguin',
    name: 'Penguin',
    cost: 2,
    traits: ['arctic', 'bird'],
    baseStats: { hp: 520, attack: 48, attackSpeed: 0.6, range: 2, mana: 60 },
    ability: {
      name: 'Ice Slide',
      description: 'Slides across the board, knocking back and damaging enemies hit',
      effect: 'DASH_DAMAGE',
      params: { damage: 90, knockbackDistance: 1 },
    },
  },

  // =====================
  // TIER 3 (cost 3) - 4 units
  // Base: HP ~700, Attack ~70
  // =====================
  {
    id: 'zebra',
    name: 'Zebra',
    cost: 3,
    traits: ['savanna', 'herbivore'],
    baseStats: { hp: 800, attack: 60, attackSpeed: 0.65, range: 1, mana: 70 },
    ability: {
      name: 'Herd Shield',
      description: 'Grants a shield to itself and adjacent allies',
      effect: 'AOE_SHIELD',
      params: { radius: 1, shieldAmount: 200, duration: 4 },
    },
  },
  {
    id: 'crocodile',
    name: 'Crocodile',
    cost: 3,
    traits: ['jungle', 'reptile'],
    baseStats: { hp: 750, attack: 75, attackSpeed: 0.6, range: 1, mana: 80 },
    ability: {
      name: 'Death Roll',
      description: 'Grabs the current target and deals heavy damage over time',
      effect: 'SINGLE_DOT',
      params: { damagePerTick: 50, ticks: 4, stunDuration: 2 },
    },
  },
  {
    id: 'shark',
    name: 'Shark',
    cost: 3,
    traits: ['ocean', 'predator'],
    baseStats: { hp: 650, attack: 85, attackSpeed: 0.7, range: 1, mana: 70 },
    ability: {
      name: 'Blood Frenzy',
      description: 'Gains attack speed and lifesteal when an enemy drops below 50% HP',
      effect: 'EXECUTE_BUFF',
      params: { attackSpeedBonus: 0.4, lifesteal: 30, duration: 5 },
    },
  },
  {
    id: 'wolf',
    name: 'Wolf',
    cost: 3,
    traits: ['arctic', 'predator'],
    baseStats: { hp: 700, attack: 78, attackSpeed: 0.75, range: 1, mana: 60 },
    ability: {
      name: 'Howl',
      description: 'Howls to boost all allies attack damage for a duration',
      effect: 'TEAM_BUFF',
      params: { attackBonus: 15, duration: 5 },
    },
  },

  // =====================
  // TIER 4 (cost 4) - 4 units
  // Base: HP ~850, Attack ~85
  // =====================
  {
    id: 'lion',
    name: 'Lion',
    cost: 4,
    traits: ['savanna', 'predator'],
    baseStats: { hp: 850, attack: 90, attackSpeed: 0.65, range: 1, mana: 80 },
    ability: {
      name: 'Roar',
      description: 'Stuns nearby enemies and reduces their armor',
      effect: 'AOE_STUN',
      params: { radius: 2, duration: 2, armorReduction: 20 },
    },
  },
  {
    id: 'gorilla',
    name: 'Gorilla',
    cost: 4,
    traits: ['jungle', 'herbivore'],
    baseStats: { hp: 1020, attack: 75, attackSpeed: 0.6, range: 1, mana: 90 },
    ability: {
      name: 'Ground Pound',
      description: 'Slams the ground, dealing damage and knocking up nearby enemies',
      effect: 'AOE_KNOCKUP',
      params: { radius: 2, damage: 250, knockupDuration: 1.5 },
    },
  },
  {
    id: 'octopus',
    name: 'Octopus',
    cost: 4,
    traits: ['ocean', 'reptile'],
    baseStats: { hp: 800, attack: 80, attackSpeed: 0.55, range: 2, mana: 80 },
    ability: {
      name: 'Ink Cloud',
      description: 'Blinds enemies in an area, causing them to miss attacks',
      effect: 'AOE_BLIND',
      params: { radius: 2, missChance: 50, duration: 3 },
    },
  },
  {
    id: 'walrus',
    name: 'Walrus',
    cost: 4,
    traits: ['arctic', 'herbivore'],
    baseStats: { hp: 1000, attack: 70, attackSpeed: 0.55, range: 1, mana: 100 },
    ability: {
      name: 'Avalanche',
      description: 'Summons an avalanche that damages and slows all enemies',
      effect: 'AOE_SLOW',
      params: { damage: 200, slowPercent: 40, duration: 3 },
    },
  },

  // =====================
  // TIER 5 (cost 5) - 3 units
  // Base: HP ~1000, Attack ~100
  // =====================
  {
    id: 'eagle',
    name: 'Eagle',
    cost: 5,
    traits: ['savanna', 'bird'],
    baseStats: { hp: 850, attack: 110, attackSpeed: 0.65, range: 4, mana: 80 },
    ability: {
      name: 'Dive Strike',
      description: 'Dives at the lowest HP enemy, dealing massive damage',
      effect: 'EXECUTE_STRIKE',
      params: { damagePercent: 300, executeThreshold: 30 },
    },
  },
  {
    id: 'whale',
    name: 'Whale',
    cost: 5,
    traits: ['ocean', 'predator'],
    baseStats: { hp: 1200, attack: 95, attackSpeed: 0.5, range: 1, mana: 100 },
    ability: {
      name: 'Tidal Wave',
      description: 'Sends a massive wave across the board, damaging and displacing all enemies',
      effect: 'BOARD_WAVE',
      params: { damage: 300, knockbackDistance: 2 },
    },
  },
  {
    id: 'polar_bear',
    name: 'Polar Bear',
    cost: 5,
    traits: ['arctic', 'predator'],
    baseStats: { hp: 1100, attack: 105, attackSpeed: 0.6, range: 1, mana: 90 },
    ability: {
      name: 'Frozen Maul',
      description: 'Mauls the current target with icy claws, dealing damage and freezing them',
      effect: 'SINGLE_FREEZE',
      params: { damage: 350, freezeDuration: 2.5 },
    },
  },
];
