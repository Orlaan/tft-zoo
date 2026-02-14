export interface HexCoord {
  q: number;
  r: number;
}

export interface WorldPos {
  x: number;
  z: number;
}

export interface UnitPlacement {
  unitId: string;
  unitType: string;
  hexQ: number;
  hexR: number;
}
