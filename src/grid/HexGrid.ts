import type { HexCoord } from '../types/index.js';

/**
 * Grid-level occupancy tracker.
 * Maps hex coordinates to unit IDs. Does NOT import Three.js.
 */
export class HexGrid {
  private occupancy = new Map<string, string>();

  private key(coord: HexCoord): string {
    return `${coord.q},${coord.r}`;
  }

  isOccupied(coord: HexCoord): boolean {
    return this.occupancy.has(this.key(coord));
  }

  getOccupant(coord: HexCoord): string | null {
    return this.occupancy.get(this.key(coord)) ?? null;
  }

  setOccupant(coord: HexCoord, unitId: string | null): void {
    const k = this.key(coord);
    if (unitId === null) {
      this.occupancy.delete(k);
    } else {
      this.occupancy.set(k, unitId);
    }
  }

  clear(): void {
    this.occupancy.clear();
  }
}
