import {
  houseFloorBoundary,
  houseMovementObstacles,
  isOnHouseFloor,
  type HouseGeometry,
} from "./house-geometry";
import {
  closedHouseDoorSegments,
  resolveHouseDoorPosition,
  type HouseDoor,
  type HouseDoorStates,
} from "./house-doors";
import type { Point, Rectangle } from "./map-geometry";

/** Precompute static geometry once per map, not once per frame. */
export function houseMovementSolids(house: HouseGeometry): Rectangle[] {
  return [...houseFloorBoundary(house), ...houseMovementObstacles(house)];
}

function hasStaticClearance(
  point: Point,
  radius: number,
  solids: readonly Rectangle[],
): boolean {
  return !solids.some(
    (box) =>
      point.x > box.x - radius &&
      point.x < box.x + box.width + radius &&
      point.y > box.y - radius &&
      point.y < box.y + box.height + radius,
  );
}

/** Apply the tie-break, then keep an occupant clear of doorway end walls. */
export function resolveClosingHouseDoor(
  house: HouseGeometry,
  solids: readonly Rectangle[],
  door: HouseDoor,
  position: Point,
  radius: number,
): Point {
  const adjusted = resolveHouseDoorPosition(door, position, radius);
  if (
    hasStaticClearance(adjusted, radius, solids) &&
    isOnHouseFloor(house, adjusted)
  )
    return adjusted;
  const axis = door.start.x === door.end.x ? "x" : "y";
  const across = axis === "x" ? "y" : "x";
  const min = Math.min(door.start[across], door.end[across]) + radius + 0.0001;
  const max = Math.max(door.start[across], door.end[across]) - radius - 0.0001;
  const candidate = {
    ...adjusted,
    [across]: Math.max(min, Math.min(max, adjusted[across])),
  };
  if (
    min <= max &&
    hasStaticClearance(candidate, radius, solids) &&
    isOnHouseFloor(house, candidate)
  )
    return candidate;
  throw new RangeError("Cannot safely resolve doorway occupant");
}

/** Swept square-footprint collision; displacement is already time-scaled. */
export function moveInHouse(
  house: HouseGeometry,
  staticSolids: readonly Rectangle[],
  doors: readonly HouseDoor[],
  states: HouseDoorStates,
  position: Point,
  displacement: Point,
  radius: number,
  now: number,
  assistOpenCorners = false,
): Point {
  if (
    ![
      position.x,
      position.y,
      displacement.x,
      displacement.y,
      radius,
      now,
    ].every(Number.isFinite) ||
    radius <= 0
  )
    throw new RangeError("Invalid house movement");
  if (
    !Number.isFinite(position.x + displacement.x) ||
    !Number.isFinite(position.y + displacement.y)
  )
    throw new RangeError("House movement exceeds coordinate range");
  if (!isOnHouseFloor(house, position))
    throw new RangeError("Participant is outside the house");
  if (!hasStaticClearance(position, radius, staticSolids))
    throw new RangeError("Participant overlaps a static obstacle");
  const closed = closedHouseDoorSegments(doors, states, now);
  const solids = [...staticSolids, ...closed];
  const moveAxis = (point: Point, delta: number, axis: "x" | "y"): number => {
    const across = axis === "x" ? "y" : "x";
    const size = axis === "x" ? "width" : "height";
    const acrossSize = axis === "x" ? "height" : "width";
    let end = point[axis] + delta;
    for (const box of solids) {
      if (
        point[across] <= box[across] - radius ||
        point[across] >= box[across] + box[acrossSize] + radius
      )
        continue;
      const near = box[axis] - radius;
      const far = box[axis] + box[size] + radius;
      if (delta > 0 && point[axis] <= near) end = Math.min(end, near);
      if (delta < 0 && point[axis] >= far) end = Math.max(end, far);
    }
    // A door may close while an occupant is already inside its collision
    // margin. Permit escape only on the side selected at closure.
    for (const box of closed) {
      if (
        box[size] !== 0 ||
        point[across] <= box[across] - radius ||
        point[across] >= box[across] + box[acrossSize] + radius
      )
        continue;
      const wall = box[axis];
      if (Math.abs(point[axis] - wall) >= radius) continue;
      if (point[axis] === wall)
        throw new RangeError("Resolve a centered occupant before movement");
      end =
        point[axis] < wall
          ? Math.min(end, wall - 0.0001)
          : Math.max(end, wall + 0.0001);
    }
    return end;
  };
  // A small wall-end correction makes open thresholds forgiving without
  // changing collision size or permitting passage through closed doors.
  if (assistOpenCorners && (displacement.x === 0) !== (displacement.y === 0)) {
    const axis = displacement.x !== 0 ? "x" : "y";
    const across = axis === "x" ? "y" : "x";
    const size = axis === "x" ? "width" : "height";
    const acrossSize = axis === "x" ? "height" : "width";
    const delta = displacement[axis];
    if (Math.abs(moveAxis(position, delta, axis) - position[axis]) < 1e-8) {
      const offsets: number[] = [];
      for (const wall of staticSolids) {
        if (wall[size] !== 0 || wall[acrossSize] === 0) continue;
        const near = wall[axis] - radius;
        const far = wall[axis] + radius;
        if (
          (delta > 0 && Math.abs(position[axis] - near) > 1e-6) ||
          (delta < 0 && Math.abs(position[axis] - far) > 1e-6)
        )
          continue;
        if (
          position[across] <= wall[across] - radius ||
          position[across] >= wall[across] + wall[acrossSize] + radius
        )
          continue;
        offsets.push(wall[across] - radius - position[across]);
        offsets.push(
          wall[across] + wall[acrossSize] + radius - position[across],
        );
      }
      offsets.sort((a, b) => Math.abs(a) - Math.abs(b));
      for (const offset of offsets) {
        if (Math.abs(offset) > radius || Math.abs(offset) < 1e-8) continue;
        const fullSlide = moveAxis(position, offset, across);
        if (Math.abs(fullSlide - (position[across] + offset)) > 1e-6) continue;
        const candidate = { ...position, [across]: fullSlide };
        if (
          !hasStaticClearance(candidate, radius, staticSolids) ||
          !isOnHouseFloor(house, candidate) ||
          Math.abs(moveAxis(candidate, delta, axis) - position[axis]) < 1e-8
        )
          continue;
        const slide =
          Math.sign(offset) * Math.min(Math.abs(offset), Math.abs(delta));
        return { ...position, [across]: position[across] + slide };
      }
    }
  }
  const x = moveAxis(position, displacement.x, "x");
  const y = moveAxis({ x, y: position.y }, displacement.y, "y");
  return { x, y };
}
