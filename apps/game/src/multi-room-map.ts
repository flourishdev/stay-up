import type { Point, Rectangle } from "./map-geometry";

export interface MapRoom {
  id: string;
  bounds: Rectangle;
}

export interface MapDoorway {
  id: string;
  rooms: readonly [string, string];
  start: Point;
  end: Point;
  state: "open" | "closed";
}

export interface MultiRoomMap {
  rooms: readonly MapRoom[];
  doorways: readonly MapDoorway[];
  movementObstacles: readonly Rectangle[];
  sightBlockers: readonly Rectangle[];
}

type Axis = "x" | "y";
interface SharedWall {
  axis: Axis;
  fixed: number;
  min: number;
  max: number;
}

function validRect(rect: Rectangle): boolean {
  return (
    [rect.x, rect.y, rect.width, rect.height].every(Number.isFinite) &&
    rect.width > 0 &&
    rect.height > 0 &&
    Number.isFinite(rect.x + rect.width) &&
    Number.isFinite(rect.y + rect.height)
  );
}

function sharedWall(a: Rectangle, b: Rectangle): SharedWall | undefined {
  if (a.x + a.width === b.x || b.x + b.width === a.x) {
    const min = Math.max(a.y, b.y);
    const max = Math.min(a.y + a.height, b.y + b.height);
    if (min < max)
      return { axis: "y", fixed: a.x + a.width === b.x ? b.x : a.x, min, max };
  }
  if (a.y + a.height === b.y || b.y + b.height === a.y) {
    const min = Math.max(a.x, b.x);
    const max = Math.min(a.x + a.width, b.x + b.width);
    if (min < max)
      return { axis: "x", fixed: a.y + a.height === b.y ? b.y : a.y, min, max };
  }
  return undefined;
}

/** Reject invalid maps before using their geometry. Room interiors may not overlap. */
export function validateMultiRoomMap(map: MultiRoomMap): void {
  const rooms = new Map<string, Rectangle>();
  for (const room of map.rooms) {
    if (!room.id.trim() || rooms.has(room.id) || !validRect(room.bounds))
      throw new Error("Invalid or duplicate room");
    for (const other of rooms.values()) {
      const a = room.bounds;
      if (
        a.x < other.x + other.width &&
        other.x < a.x + a.width &&
        a.y < other.y + other.height &&
        other.y < a.y + a.height
      )
        throw new Error("Room interiors overlap");
    }
    rooms.set(room.id, room.bounds);
  }
  for (const obstacle of [...map.movementObstacles, ...map.sightBlockers]) {
    if (!validRect(obstacle)) throw new Error("Invalid obstacle");
  }
  const ids = new Set<string>();
  const openings: { wall: SharedWall; min: number; max: number }[] = [];
  for (const door of map.doorways) {
    if (
      !door.id.trim() ||
      ids.has(door.id) ||
      (door.state !== "open" && door.state !== "closed")
    )
      throw new Error("Invalid or duplicate doorway");
    ids.add(door.id);
    const a = rooms.get(door.rooms[0]);
    const b = rooms.get(door.rooms[1]);
    if (!a || !b || door.rooms[0] === door.rooms[1])
      throw new Error("Invalid doorway rooms");
    const wall = sharedWall(a, b);
    if (!wall) throw new Error("Doorway rooms do not share a wall");
    const fixedAxis = wall.axis === "x" ? "y" : "x";
    const min = Math.min(door.start[wall.axis], door.end[wall.axis]);
    const max = Math.max(door.start[wall.axis], door.end[wall.axis]);
    if (
      ![door.start.x, door.start.y, door.end.x, door.end.y].every(
        Number.isFinite,
      ) ||
      door.start[fixedAxis] !== wall.fixed ||
      door.end[fixedAxis] !== wall.fixed ||
      min >= max ||
      min < wall.min ||
      max > wall.max
    )
      throw new Error("Doorway opening is outside the shared wall");
    if (
      openings.some(
        (other) =>
          other.wall.axis === wall.axis &&
          other.wall.fixed === wall.fixed &&
          min < other.max &&
          other.min < max,
      )
    )
      throw new Error("Doorway openings overlap");
    openings.push({ wall, min, max });
  }
}

/** Derive zero-thickness wall segments and closed-door blockers without altering inputs. */
export function mapSightBlockers(map: MultiRoomMap): Rectangle[] {
  validateMultiRoomMap(map);
  const result = map.sightBlockers.map((rect) => ({ ...rect }));
  const add = (axis: Axis, fixed: number, min: number, max: number) => {
    if (max <= min) return;
    result.push(
      axis === "x"
        ? { x: min, y: fixed, width: max - min, height: 0 }
        : { x: fixed, y: min, width: 0, height: max - min },
    );
  };
  for (const room of map.rooms) {
    const { x, y, width, height } = room.bounds;
    for (const wall of [
      { axis: "x" as const, fixed: y, min: x, max: x + width },
      { axis: "x" as const, fixed: y + height, min: x, max: x + width },
      { axis: "y" as const, fixed: x, min: y, max: y + height },
      { axis: "y" as const, fixed: x + width, min: y, max: y + height },
    ]) {
      const fixedAxis = wall.axis === "x" ? "y" : "x";
      const gaps = map.doorways
        .filter(
          (door) =>
            door.rooms.includes(room.id) &&
            door.start[fixedAxis] === wall.fixed &&
            door.end[fixedAxis] === wall.fixed,
        )
        .map((door) => ({
          min: Math.min(door.start[wall.axis], door.end[wall.axis]),
          max: Math.max(door.start[wall.axis], door.end[wall.axis]),
          state: door.state,
        }))
        .sort((a, b) => a.min - b.min);
      let cursor = wall.min;
      for (const gap of gaps) {
        add(wall.axis, wall.fixed, cursor, gap.min);
        if (gap.state === "closed")
          add(wall.axis, wall.fixed, gap.min, gap.max);
        cursor = gap.max;
      }
      add(wall.axis, wall.fixed, cursor, wall.max);
    }
  }
  return result;
}
