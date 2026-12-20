/** Ground-plane coordinates in game world units. */
export interface Point {
  x: number;
  y: number;
}

export interface Rectangle extends Point {
  width: number;
  height: number;
}

/** Movement and sight geometry are intentionally independent. */
export interface MapGeometry {
  movementObstacles: readonly Rectangle[];
  sightBlockers: readonly Rectangle[];
}
