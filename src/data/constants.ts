/** Copies of each unit available in the shared pool, by cost tier */
export const POOL_SIZES: Record<number, number> = {
  1: 22,
  2: 18,
  3: 14,
  4: 8,
  5: 7,
};

/** Shop roll odds: probability of each cost tier by player level */
export const SHOP_ODDS: Record<number, number[]> = {
  // [tier1%, tier2%, tier3%, tier4%, tier5%]
  1: [100, 0, 0, 0, 0],
  2: [100, 0, 0, 0, 0],
  3: [75, 25, 0, 0, 0],
  4: [55, 30, 15, 0, 0],
  5: [45, 33, 20, 2, 0],
  6: [30, 40, 25, 5, 0],
  7: [19, 30, 40, 10, 1],
  8: [15, 20, 32, 30, 3],
  9: [10, 17, 25, 33, 15],
};

/** XP required to reach each level (cumulative) */
export const XP_TABLE: Record<number, number> = {
  2: 2,
  3: 6,
  4: 10,
  5: 20,
  6: 36,
  7: 60,
  8: 84,
  9: 100,
};

/** Board slots available at each player level */
export const BOARD_SIZE_BY_LEVEL: Record<number, number> = {
  1: 1,
  2: 2,
  3: 3,
  4: 4,
  5: 5,
  6: 6,
  7: 7,
  8: 8,
  9: 9,
};

/** Economy constants */
export const ECONOMY = {
  BASE_INCOME: 5,
  INTEREST_PER_10_GOLD: 1,
  INTEREST_CAP: 5,
  WIN_BONUS: 1,
  REROLL_COST: 2,
  XP_BUY_COST: 4,
  XP_BUY_AMOUNT: 4,
  XP_PER_ROUND: 2,
  SHOP_SIZE: 5,
  BENCH_SIZE: 9,
  STARTING_GOLD: 5,
  STARTING_HP: 100,
  STARTING_LEVEL: 1,
} as const;

/** Item system constraints */
export const ITEM_SYSTEM = {
  BENCH_SIZE: 10,
  UNIT_ITEM_LIMIT: 3,
} as const;

/** Streak bonus gold */
export const STREAK_BONUSES: Record<number, number> = {
  0: 0,
  1: 0,
  2: 0,
  3: 1,
  4: 1,
  5: 2,
  6: 3,
};

/** Get streak bonus gold for a given streak length */
export function getStreakBonus(streakLength: number): number {
  if (streakLength >= 6) return 3;
  return STREAK_BONUSES[streakLength] ?? 0;
}

/** Star upgrade stat multipliers */
export const STAR_MULTIPLIERS = {
  1: { hp: 1, attack: 1 },
  2: { hp: 1.8, attack: 1.5 },
  3: { hp: 3.24, attack: 2.25 },
} as const;
