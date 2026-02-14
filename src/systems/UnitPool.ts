import { UNIT_DEFINITIONS } from '../data/units.ts';
import { POOL_SIZES } from '../data/constants.ts';

export class UnitPool {
  private pool = new Map<string, number>();

  constructor() {
    for (const def of UNIT_DEFINITIONS) {
      const copies = POOL_SIZES[def.cost];
      if (copies !== undefined) {
        this.pool.set(def.id, copies);
      }
    }
  }

  /** Remove one copy from pool. Returns false if none available. */
  take(unitDefId: string): boolean {
    const count = this.pool.get(unitDefId) ?? 0;
    if (count <= 0) return false;
    this.pool.set(unitDefId, count - 1);
    return true;
  }

  /** Return copies to pool (on sell or player elimination). */
  return(unitDefId: string, count: number = 1): void {
    const current = this.pool.get(unitDefId) ?? 0;
    this.pool.set(unitDefId, current + count);
  }

  /** Get available units of a given cost tier for shop rolling. */
  getAvailableByTier(cost: number): { id: string; count: number }[] {
    return UNIT_DEFINITIONS
      .filter((d) => d.cost === cost)
      .map((d) => ({ id: d.id, count: this.pool.get(d.id) ?? 0 }))
      .filter((u) => u.count > 0);
  }

  /** Get current pool count for a specific unit. */
  getCount(unitDefId: string): number {
    return this.pool.get(unitDefId) ?? 0;
  }
}
