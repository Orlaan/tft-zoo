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
    armor: number;
    magicResist: number;
  };
  ability: {
    name: string;
    description: string;
    effect: string;
    params: Record<string, number>;
  };
}

// Stat targets by role:
// - Tanks: highest HP + armor + magic resist, lower attack DPS.
// - Attack carries: lower durability, highest attack DPS.
// - Magic carries: mid durability, lower basic-attack DPS.
export const UNIT_DEFINITIONS: UnitDefinition[] = [
  // =====================
  // TIER 1 (cost 1)
  // =====================
  {
    id: 'rabbit',
    name: 'Rabbit',
    cost: 1,
    traits: ['savanna', 'herbivore'],
    baseStats: {
      hp: 560,
      attack: 33,
      attackSpeed: 0.66,
      range: 1,
      mana: 50,
      armor: 36,
      magicResist: 30,
    },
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
    baseStats: {
      hp: 320,
      attack: 50,
      attackSpeed: 0.68,
      range: 3,
      mana: 60,
      armor: 14,
      magicResist: 20,
    },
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
    baseStats: {
      hp: 640,
      attack: 29,
      attackSpeed: 0.56,
      range: 1,
      mana: 60,
      armor: 48,
      magicResist: 40,
    },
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
    baseStats: {
      hp: 400,
      attack: 43,
      attackSpeed: 0.72,
      range: 1,
      mana: 40,
      armor: 16,
      magicResist: 22,
    },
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
    baseStats: {
      hp: 350,
      attack: 58,
      attackSpeed: 0.8,
      range: 1,
      mana: 50,
      armor: 14,
      magicResist: 16,
    },
    ability: {
      name: 'Camouflage',
      description: 'Becomes untargetable briefly, then strikes with bonus damage',
      effect: 'STEALTH_STRIKE',
      params: { duration: 1, bonusDamage: 60 },
    },
  },

  // =====================
  // TIER 2 (cost 2)
  // =====================
  {
    id: 'hyena',
    name: 'Hyena',
    cost: 2,
    traits: ['savanna', 'predator'],
    baseStats: {
      hp: 500,
      attack: 74,
      attackSpeed: 0.84,
      range: 1,
      mana: 60,
      armor: 22,
      magicResist: 18,
    },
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
    baseStats: {
      hp: 510,
      attack: 54,
      attackSpeed: 0.69,
      range: 1,
      mana: 50,
      armor: 24,
      magicResist: 28,
    },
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
    baseStats: {
      hp: 430,
      attack: 62,
      attackSpeed: 0.64,
      range: 3,
      mana: 70,
      armor: 18,
      magicResist: 24,
    },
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
    baseStats: {
      hp: 470,
      attack: 56,
      attackSpeed: 0.62,
      range: 2,
      mana: 60,
      armor: 20,
      magicResist: 30,
    },
    ability: {
      name: 'Ice Slide',
      description: 'Slides across the board, knocking back and damaging enemies hit',
      effect: 'DASH_DAMAGE',
      params: { damage: 90, knockbackDistance: 1 },
    },
  },

  // =====================
  // TIER 3 (cost 3)
  // =====================
  {
    id: 'zebra',
    name: 'Zebra',
    cost: 3,
    traits: ['savanna', 'herbivore'],
    baseStats: {
      hp: 1020,
      attack: 56,
      attackSpeed: 0.62,
      range: 1,
      mana: 70,
      armor: 56,
      magicResist: 46,
    },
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
    baseStats: {
      hp: 620,
      attack: 94,
      attackSpeed: 0.69,
      range: 1,
      mana: 80,
      armor: 28,
      magicResist: 24,
    },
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
    baseStats: {
      hp: 560,
      attack: 102,
      attackSpeed: 0.78,
      range: 1,
      mana: 70,
      armor: 22,
      magicResist: 20,
    },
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
    baseStats: {
      hp: 610,
      attack: 90,
      attackSpeed: 0.82,
      range: 1,
      mana: 60,
      armor: 24,
      magicResist: 22,
    },
    ability: {
      name: 'Howl',
      description: 'Howls to boost all allies attack damage for a duration',
      effect: 'TEAM_BUFF',
      params: { attackBonus: 15, duration: 5 },
    },
  },

  // =====================
  // TIER 4 (cost 4)
  // =====================
  {
    id: 'lion',
    name: 'Lion',
    cost: 4,
    traits: ['savanna', 'predator'],
    baseStats: {
      hp: 1180,
      attack: 78,
      attackSpeed: 0.62,
      range: 1,
      mana: 80,
      armor: 62,
      magicResist: 50,
    },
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
    baseStats: {
      hp: 1320,
      attack: 70,
      attackSpeed: 0.58,
      range: 1,
      mana: 90,
      armor: 70,
      magicResist: 58,
    },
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
    baseStats: {
      hp: 700,
      attack: 84,
      attackSpeed: 0.58,
      range: 2,
      mana: 80,
      armor: 28,
      magicResist: 36,
    },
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
    baseStats: {
      hp: 1280,
      attack: 66,
      attackSpeed: 0.52,
      range: 1,
      mana: 100,
      armor: 74,
      magicResist: 64,
    },
    ability: {
      name: 'Avalanche',
      description: 'Summons an avalanche that damages and slows all enemies',
      effect: 'AOE_SLOW',
      params: { damage: 200, slowPercent: 40, duration: 3 },
    },
  },

  // =====================
  // TIER 5 (cost 5)
  // =====================
  {
    id: 'eagle',
    name: 'Eagle',
    cost: 5,
    traits: ['savanna', 'bird'],
    baseStats: {
      hp: 760,
      attack: 132,
      attackSpeed: 0.74,
      range: 4,
      mana: 80,
      armor: 24,
      magicResist: 22,
    },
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
    baseStats: {
      hp: 1420,
      attack: 88,
      attackSpeed: 0.48,
      range: 1,
      mana: 100,
      armor: 54,
      magicResist: 60,
    },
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
    baseStats: {
      hp: 1160,
      attack: 92,
      attackSpeed: 0.58,
      range: 1,
      mana: 90,
      armor: 44,
      magicResist: 52,
    },
    ability: {
      name: 'Frozen Maul',
      description: 'Mauls the current target with icy claws, dealing damage and freezing them',
      effect: 'SINGLE_FREEZE',
      params: { damage: 350, freezeDuration: 2.5 },
    },
  },
];
