import { ECONOMY, getStreakBonus } from '../data/constants.js';
import { playerStore } from '../state/PlayerState.js';
import { eventBus } from '../core/EventBus.js';

export interface IncomeBreakdown {
  base: number;
  interest: number;
  streak: number;
  winBonus: number;
  total: number;
}

/**
 * Calculate round income breakdown.
 * Formula: 5 base + interest (1 per 10 gold, cap 5) + streak bonus + win bonus.
 */
export function calculateRoundIncome(
  gold: number,
  winStreak: number,
  lossStreak: number,
  didWin: boolean,
): IncomeBreakdown {
  const base = ECONOMY.BASE_INCOME;
  const interest = Math.min(
    Math.floor(gold / 10) * ECONOMY.INTEREST_PER_10_GOLD,
    ECONOMY.INTEREST_CAP,
  );
  const streakLength = didWin ? winStreak : lossStreak;
  const streak = getStreakBonus(streakLength);
  const winBonus = didWin ? ECONOMY.WIN_BONUS : 0;
  const total = base + interest + streak + winBonus;

  return { base, interest, streak, winBonus, total };
}

/**
 * Apply round income to the player store.
 * Records win/loss, calculates income, adds gold, and emits event.
 */
export function applyRoundIncome(didWin: boolean): IncomeBreakdown {
  const state = playerStore.getState();

  // Record the round result first to update streaks
  if (didWin) {
    state.recordWin();
  } else {
    state.recordLoss();
  }

  // Get updated state with new streak values
  const updated = playerStore.getState();

  const income = calculateRoundIncome(
    updated.gold,
    updated.winStreak,
    updated.lossStreak,
    didWin,
  );

  state.addGold(income.total);

  // Add free XP per round
  state.addXP(ECONOMY.XP_PER_ROUND);

  eventBus.emit('ROUND_INCOME', {
    base: income.base,
    interest: income.interest,
    streak: income.streak,
    total: income.total,
  });

  return income;
}
