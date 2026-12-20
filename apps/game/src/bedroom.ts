import type { Point, Rectangle } from "./map-geometry";
export type { Point } from "./map-geometry";
export type Footprint = Rectangle;

export const room: Footprint = { x: 50, y: 138, width: 700, height: 332 };
export const furniture = {
  // The bed's illustrated headboard extends above its occupied floor area.
  bed: { x: 132, y: 250, width: 172, height: 49 },
  wardrobe: { x: 548, y: 217, width: 112, height: 58 },
  chest: { x: 592, y: 349, width: 94, height: 48 },
} satisfies Record<string, Footprint>;

// A tall wardrobe blocks sight; floor-level bed and chest do not.
// Sight and movement footprints are separate, even where coordinates coincide.
export const bedroomSightBlockers: readonly Footprint[] = [
  { x: 548, y: 217, width: 112, height: 58 },
];

export const spawnPoints = {
  a: { x: 216, y: 419 },
  b: { x: 89, y: 338 },
  c: { x: 510, y: 421 },
  d: { x: 408, y: 191 },
} satisfies Record<string, Point>;
export const childRadius = 9;
const speed = 165;
const obstacles = Object.values(furniture);

export function moveChild(
  position: Point,
  direction: Point,
  seconds: number,
): Point {
  const length = Math.max(1, Math.hypot(direction.x, direction.y));
  const distance = (speed * seconds) / length;
  const x = moveAxis(position, direction.x * distance, "x");
  const y = moveAxis({ x, y: position.y }, direction.y * distance, "y");
  return { x, y };
}

function moveAxis(position: Point, delta: number, axis: "x" | "y"): number {
  if (delta === 0) return position[axis];

  const across = axis === "x" ? "y" : "x";
  const size = axis === "x" ? "width" : "height";
  const acrossSize = axis === "x" ? "height" : "width";
  const start = position[axis];
  let end = Math.max(
    room[axis] + childRadius,
    Math.min(room[axis] + room[size] - childRadius, start + delta),
  );

  // Sweep to the nearest obstacle face so long updates can't skip furniture.
  for (const obstacle of obstacles) {
    if (
      position[across] <= obstacle[across] - childRadius ||
      position[across] >= obstacle[across] + obstacle[acrossSize] + childRadius
    )
      continue;

    const near = obstacle[axis] - childRadius;
    const far = obstacle[axis] + obstacle[size] + childRadius;
    if (delta > 0 && start <= near) end = Math.min(end, near);
    if (delta < 0 && start >= far) end = Math.max(end, far);
  }
  return end;
}
