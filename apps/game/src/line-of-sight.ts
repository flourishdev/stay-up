import type { Point, Rectangle } from "./map-geometry";

/**
 * Tests a finite line segment against rectangular sight blockers. Touching an
 * edge or corner blocks sight, including when either endpoint is on a blocker.
 * Callers must supply finite coordinates and non-negative rectangle dimensions;
 * a zero dimension represents a wall segment and two zero dimensions a point.
 */
export function hasLineOfSight(
  from: Point,
  to: Point,
  blockers: readonly Rectangle[],
): boolean {
  return !blockers.some((blocker) => intersects(from, to, blocker));
}

function intersects(from: Point, to: Point, box: Rectangle): boolean {
  let enter = 0;
  let exit = 1;
  for (const axis of ["x", "y"] as const) {
    const start = from[axis];
    const delta = to[axis] - start;
    const min = box[axis];
    const max = min + (axis === "x" ? box.width : box.height);
    if (delta === 0) {
      if (start < min || start > max) return false;
      continue;
    }
    const a = (min - start) / delta;
    const b = (max - start) / delta;
    enter = Math.max(enter, Math.min(a, b));
    exit = Math.min(exit, Math.max(a, b));
    if (enter > exit) return false;
  }
  return true;
}
