import { UNIT_DEFINITIONS } from './units.js';

const VALID_UNIT_IDS = new Set(UNIT_DEFINITIONS.map((unit) => unit.id));

/**
 * Resolve local GLB path for a unit model downloaded under /public.
 */
export function getUnitModelPath(defId: string): string | null {
  if (!VALID_UNIT_IDS.has(defId)) {
    return null;
  }

  return `assets/models/animals_poly_pizza/${defId}/${defId}.glb`;
}

