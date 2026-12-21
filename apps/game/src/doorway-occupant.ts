import type { Point } from "./map-geometry";
import { validateMultiRoomMap, type MultiRoomMap } from "./multi-room-map";

export const centeredDoorwayOffset = 0.0001;

/** Select the exit side for an occupant; collision escape is handled separately. */
export function resolveDoorwayOccupant(
  map: MultiRoomMap,
  doorwayId: string,
  position: Point,
): { roomId: string; position: Point } {
  validateMultiRoomMap(map);
  if (!Number.isFinite(position.x) || !Number.isFinite(position.y))
    throw new RangeError("Occupant coordinates must be finite");
  const doorway = map.doorways.find((door) => door.id === doorwayId);
  if (!doorway) throw new Error("Unknown doorway");
  const axis = doorway.start.x === doorway.end.x ? "x" : "y";
  const wall = doorway.start[axis];
  const adjusted =
    position[axis] === wall
      ? {
          x: position.x + centeredDoorwayOffset,
          y: position.y + centeredDoorwayOffset,
        }
      : { ...position };
  if (
    !Number.isFinite(adjusted.x) ||
    !Number.isFinite(adjusted.y) ||
    adjusted[axis] === wall
  )
    throw new RangeError("Centered doorway offset cannot be represented");
  const positive = adjusted[axis] > wall;
  const room = map.rooms.find(
    (candidate) =>
      doorway.rooms.includes(candidate.id) &&
      (positive
        ? candidate.bounds[axis] === wall
        : candidate.bounds[axis] +
            (axis === "x"
              ? candidate.bounds.width
              : candidate.bounds.height) ===
          wall),
  );
  if (!room) throw new Error("Doorway does not identify an exit room");
  return { roomId: room.id, position: adjusted };
}
