import { defineHex, Grid, rectangle, Orientation } from 'honeycomb-grid';
import type { HexCoord, WorldPos } from '../types/index.js';
import { DEFAULT_GRID_CONFIG } from './types.js';

// Define hex class with flat-top orientation
const BoardHex = defineHex({
  dimensions: DEFAULT_GRID_CONFIG.hexRadius,
  orientation: Orientation.FLAT,
  origin: 'topLeft',
});

// Create the grid (4 rows x 7 cols, standard TFT board)
const grid = new Grid(
  BoardHex,
  rectangle({ width: DEFAULT_GRID_CONFIG.cols, height: DEFAULT_GRID_CONFIG.rows }),
);

/**
 * Convert a hex coordinate to a Three.js world position.
 * honeycomb x -> Three.js x, honeycomb y -> Three.js z
 */
export function hexToWorld(coord: HexCoord): WorldPos {
  const hex = grid.getHex(coord);
  if (!hex) throw new Error(`Hex not found: ${coord.q}, ${coord.r}`);
  return { x: hex.x, z: hex.y };
}

/**
 * Convert a Three.js world position to a hex coordinate.
 * Returns null if the position is outside the grid.
 */
export function worldToHex(worldPos: WorldPos): HexCoord | null {
  const hex = grid.pointToHex(
    { x: worldPos.x, y: worldPos.z },
    { allowOutside: false },
  );
  return hex ? { q: hex.q, r: hex.r } : null;
}

/**
 * Get all hex coordinates in the grid.
 */
export function getAllHexCoords(): HexCoord[] {
  const coords: HexCoord[] = [];
  grid.forEach((hex) => coords.push({ q: hex.q, r: hex.r }));
  return coords;
}

// Axial direction vectors for flat-top hex neighbors
const NEIGHBOR_DIRECTIONS: HexCoord[] = [
  { q: 1, r: 0 },
  { q: 1, r: -1 },
  { q: 0, r: -1 },
  { q: -1, r: 0 },
  { q: -1, r: 1 },
  { q: 0, r: 1 },
];

/**
 * Get valid neighbors of a hex within the grid.
 */
export function getNeighbors(coord: HexCoord): HexCoord[] {
  return NEIGHBOR_DIRECTIONS
    .map((d) => ({ q: coord.q + d.q, r: coord.r + d.r }))
    .filter((c) => grid.getHex(c) !== undefined);
}

/**
 * Calculate the distance between two hexes using cube distance formula.
 */
export function hexDistance(a: HexCoord, b: HexCoord): number {
  // Convert axial to cube: s = -q - r
  const as = -a.q - a.r;
  const bs = -b.q - b.r;
  return Math.max(
    Math.abs(a.q - b.q),
    Math.abs(a.r - b.r),
    Math.abs(as - bs),
  );
}

/**
 * Get the world-space center of the entire grid.
 * Used for camera targeting.
 */
export function getGridCenter(): WorldPos {
  let sumX = 0;
  let sumZ = 0;
  let count = 0;
  grid.forEach((hex) => {
    sumX += hex.x;
    sumZ += hex.y;
    count++;
  });
  return { x: sumX / count, z: sumZ / count };
}
