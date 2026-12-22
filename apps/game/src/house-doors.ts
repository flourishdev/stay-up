import {
  advanceDoor,
  doorAllowsPassage,
  requestDoor,
  type DoorState,
} from "./door-transitions";
import type { Point, Rectangle } from "./map-geometry";

export interface HouseDoor {
  id: string;
  start: Point;
  end: Point;
}

/** Owner-approved doorway locations, in source map pixels. */
export const houseDoors: readonly HouseDoor[] = [
  { id: "office", start: { x: 1768, y: 728 }, end: { x: 1984, y: 728 } },
  { id: "space", start: { x: 2464, y: 1712 }, end: { x: 2464, y: 1928 } },
  { id: "woodland", start: { x: 2176, y: 2608 }, end: { x: 2176, y: 2824 } },
  { id: "laundry", start: { x: 560, y: 3318 }, end: { x: 560, y: 3534 } },
  { id: "bathroom", start: { x: 3048, y: 2812 }, end: { x: 3048, y: 3028 } },
  { id: "parents", start: { x: 3660, y: 3080 }, end: { x: 3876, y: 3080 } },
];

export type HouseDoorStates = Readonly<Record<string, DoorState>>;

export function initialHouseDoorStates(
  doors: readonly HouseDoor[],
): HouseDoorStates {
  return Object.fromEntries(doors.map((door) => [door.id, { kind: "open" }]));
}

/** Choose the nearest door, breaking equal-distance ties by ID. */
export function nearbyHouseDoor(
  doors: readonly HouseDoor[],
  position: Point,
  reach: number,
): HouseDoor | undefined {
  if (![position.x, position.y, reach].every(Number.isFinite) || reach < 0)
    throw new RangeError("Invalid interaction position or reach");
  return doors
    .map((door) => {
      const x = Math.max(
        Math.min(door.start.x, door.end.x),
        Math.min(position.x, Math.max(door.start.x, door.end.x)),
      );
      const y = Math.max(
        Math.min(door.start.y, door.end.y),
        Math.min(position.y, Math.max(door.start.y, door.end.y)),
      );
      return { door, distance: Math.hypot(position.x - x, position.y - y) };
    })
    .filter(({ distance }) => distance <= reach)
    .sort(
      (a, b) => a.distance - b.distance || a.door.id.localeCompare(b.door.id),
    )[0]?.door;
}

/** Apply one toggle; concurrent commands cannot reverse a transition. */
export function toggleHouseDoor(
  states: HouseDoorStates,
  id: string,
  now: number,
): HouseDoorStates {
  const state = states[id];
  if (!state) throw new Error("Unknown house door");
  const current = advanceDoor(state, now);
  if (current.kind === "opening" || current.kind === "closing") return states;
  return {
    ...states,
    [id]: requestDoor(
      current,
      current.kind === "open" ? "closed" : "open",
      now,
    ),
  };
}

/** Closed segments block sight, wand actions and movement. */
export function closedHouseDoorSegments(
  doors: readonly HouseDoor[],
  states: HouseDoorStates,
  now: number,
): Rectangle[] {
  return doors.flatMap((door) => {
    const state = states[door.id];
    if (!state) throw new Error("Missing house door state");
    if (doorAllowsPassage(state, now)) return [];
    return [
      {
        x: Math.min(door.start.x, door.end.x),
        y: Math.min(door.start.y, door.end.y),
        width: Math.abs(door.end.x - door.start.x),
        height: Math.abs(door.end.y - door.start.y),
      },
    ];
  });
}

/** Break an exact threshold tie using the agreed offset in both coordinates. */
export function resolveHouseDoorPosition(
  door: HouseDoor,
  position: Point,
  radius = 0,
): Point {
  if (![position.x, position.y, radius].every(Number.isFinite) || radius < 0)
    throw new RangeError("Invalid occupant position");
  const axis = door.start.x === door.end.x ? "x" : "y";
  const across = axis === "x" ? "y" : "x";
  if (
    position[axis] !== door.start[axis] ||
    position[across] <
      Math.min(door.start[across], door.end[across]) - radius ||
    position[across] > Math.max(door.start[across], door.end[across]) + radius
  )
    return { ...position };
  const shifted = { x: position.x + 0.0001, y: position.y + 0.0001 };
  if (
    shifted[axis] === position[axis] ||
    !Number.isFinite(shifted.x) ||
    !Number.isFinite(shifted.y)
  )
    throw new RangeError("Doorway offset cannot be represented");
  return shifted;
}
