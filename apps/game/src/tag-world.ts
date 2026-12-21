import { childRadius, furniture, room, type Point } from "./bedroom";
import type { Rectangle } from "./map-geometry";
import { mapSightBlockers, type MultiRoomMap } from "./multi-room-map";

export const secondRoomWardrobes: readonly Rectangle[] = [
  { x: 960, y: 215, width: 112, height: 58 },
  { x: 1248, y: 310, width: 112, height: 58 },
];

/** Temporary layout: two adjacent rooms, connected by one fixed-open doorway. */
export const tagWorld: MultiRoomMap = {
  rooms: [
    { id: "bedroom", bounds: room },
    { id: "second-room", bounds: { ...room, x: room.x + room.width } },
  ],
  doorways: [
    {
      id: "doorway",
      rooms: ["bedroom", "second-room"],
      start: { x: room.x + room.width, y: 265 },
      end: { x: room.x + room.width, y: 345 },
      state: "open",
    },
  ],
  movementObstacles: [...Object.values(furniture), ...secondRoomWardrobes],
  sightBlockers: [{ ...furniture.wardrobe }, ...secondRoomWardrobes],
};

export const tagBounds = {
  x: room.x,
  y: room.y,
  width: room.width * 2,
  height: room.height,
};
export const tagSightBlockers = mapSightBlockers(tagWorld);
export const closedTagWorld: MultiRoomMap = {
  ...tagWorld,
  doorways: tagWorld.doorways.map((door) => ({ ...door, state: "closed" })),
};
export const closedTagSightBlockers = mapSightBlockers(closedTagWorld);
const wallBlockers = mapSightBlockers({ ...tagWorld, sightBlockers: [] });
const closedWallBlockers = mapSightBlockers({
  ...closedTagWorld,
  sightBlockers: [],
});
const solids: readonly Rectangle[] = [
  ...wallBlockers,
  ...tagWorld.movementObstacles,
];
const closedSolids: readonly Rectangle[] = [
  ...closedWallBlockers,
  ...tagWorld.movementObstacles,
];
const speed = 165;

/** Swept axis collision shared by players and bots. */
export function moveInTagWorld(
  position: Point,
  direction: Point,
  seconds: number,
  closed = false,
): Point {
  const distance =
    (speed * seconds) / Math.max(1, Math.hypot(direction.x, direction.y));
  const moveAxis = (point: Point, delta: number, axis: "x" | "y") => {
    if (delta === 0) return point[axis];
    const across = axis === "x" ? "y" : "x";
    const size = axis === "x" ? "width" : "height";
    const acrossSize = axis === "x" ? "height" : "width";
    const start = point[axis];
    let end = Math.max(
      tagBounds[axis] + childRadius,
      Math.min(tagBounds[axis] + tagBounds[size] - childRadius, start + delta),
    );
    for (const obstacle of closed ? closedSolids : solids) {
      if (
        point[across] <= obstacle[across] - childRadius ||
        point[across] >= obstacle[across] + obstacle[acrossSize] + childRadius
      )
        continue;
      const near = obstacle[axis] - childRadius;
      const far = obstacle[axis] + obstacle[size] + childRadius;
      if (delta > 0 && start <= near) end = Math.min(end, near);
      if (delta < 0 && start >= far) end = Math.max(end, far);
    }
    return end;
  };
  const x = moveAxis(position, direction.x * distance, "x");
  const y = moveAxis({ x, y: position.y }, direction.y * distance, "y");
  // A participant caught within the closed door's collision margin can leave
  // on their assigned side but cannot cross the wall while doing so.
  const door = tagWorld.doorways[0];
  const wall = door.start.x;
  if (closed && Math.abs(position.x - wall) < childRadius) {
    return {
      x:
        position.x < wall
          ? Math.min(x, wall - 0.0001)
          : Math.max(x, wall + 0.0001),
      y,
    };
  }
  return { x, y };
}
