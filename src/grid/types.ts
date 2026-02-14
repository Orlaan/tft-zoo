export interface GridConfig {
  cols: number;
  rows: number;
  hexRadius: number;
}

export const DEFAULT_GRID_CONFIG: GridConfig = {
  cols: 7,
  rows: 4,
  hexRadius: 1,
};
