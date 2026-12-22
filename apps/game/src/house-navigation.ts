import { houseGeometry, isOnHouseFloor } from "./house-geometry";
import {
  closedHouseDoorSegments,
  houseDoors,
  type HouseDoorStates,
} from "./house-doors";
import { houseMovementSolids, moveInHouse } from "./house-movement";
import type { Point, Rectangle } from "./map-geometry";

const step = 48;
const radius = 24;
const columns = Math.floor(houseGeometry.width / step);
const rows = Math.floor(houseGeometry.height / step);
const solids = houseMovementSolids(houseGeometry);
const nodes = Array.from({ length: columns * rows }, (_, i) => ({
  x: (i % columns) * step + step / 2,
  y: Math.floor(i / columns) * step + step / 2,
}));

function clear(point: Point): boolean {
  return (
    isOnHouseFloor(houseGeometry, point) &&
    !solids.some(
      (box) =>
        point.x > box.x - radius &&
        point.x < box.x + box.width + radius &&
        point.y > box.y - radius &&
        point.y < box.y + box.height + radius,
    )
  );
}

const walkable = nodes.map(clear);

function blockedByDoor(from: Point, to: Point, door: Rectangle): boolean {
  const horizontal = from.y === to.y;
  const axis = horizontal ? "x" : "y";
  const across = horizontal ? "y" : "x";
  const size = horizontal ? "width" : "height";
  const acrossSize = horizontal ? "height" : "width";
  return (
    from[across] > door[across] - radius &&
    from[across] < door[across] + door[acrossSize] + radius &&
    Math.max(from[axis], to[axis]) > door[axis] - radius &&
    Math.min(from[axis], to[axis]) < door[axis] + door[size] + radius
  );
}

// Floor and furniture never change during a session. Build their graph once;
// only the small set of dynamic door segments is checked during each route.
const staticNeighbors = nodes.map((node, current) => {
  if (!walkable[current]) return [];
  const col = current % columns,
    row = Math.floor(current / columns);
  return [
    [1, 0],
    [0, 1],
    [-1, 0],
    [0, -1],
  ].flatMap(([dx, dy]) => {
    if (col + dx < 0 || col + dx >= columns || row + dy < 0 || row + dy >= rows)
      return [];
    const next = current + dx + dy * columns;
    return walkable[next] &&
      !solids.some((box) => blockedByDoor(node, nodes[next], box))
      ? [next]
      : [];
  });
});

export function canMoveHouseDirectly(
  from: Point,
  to: Point,
  states: HouseDoorStates,
  now: number,
): boolean {
  try {
    const result = moveInHouse(
      houseGeometry,
      solids,
      houseDoors,
      states,
      from,
      { x: to.x - from.x, y: to.y - from.y },
      radius,
      now,
    );
    return result.x === to.x && result.y === to.y;
  } catch (error) {
    if (error instanceof RangeError) return false;
    throw error;
  }
}

/** Find a legal next waypoint; null means no route under the current door states. */
export function nextHouseWaypoint(
  from: Point,
  target: Point,
  states: HouseDoorStates,
  now: number,
): Point | null {
  if (!clear(from) || !clear(target)) return null;
  const nearest = (p: Point) => {
    const col = Math.floor(p.x / step),
      row = Math.floor(p.y / step);
    let best = -1,
      distance = Infinity;
    for (let y = Math.max(0, row - 2); y <= Math.min(rows - 1, row + 2); y++)
      for (
        let x = Math.max(0, col - 2);
        x <= Math.min(columns - 1, col + 2);
        x++
      ) {
        const index = y * columns + x,
          node = nodes[index];
        const d = Math.hypot(node.x - p.x, node.y - p.y);
        if (
          walkable[index] &&
          d < distance &&
          canMoveHouseDirectly(p, node, states, now)
        ) {
          best = index;
          distance = d;
        }
      }
    return best;
  };
  const start = nearest(from),
    end = nearest(target);
  if (start < 0 || end < 0) return null;
  if (start === end)
    return canMoveHouseDirectly(from, target, states, now) ? target : null;
  const closed = closedHouseDoorSegments(houseDoors, states, now);
  const previous = new Int32Array(nodes.length).fill(-2);
  const queue = [start];
  previous[start] = -1;
  for (let i = 0; i < queue.length && previous[end] === -2; i++) {
    const current = queue[i];
    for (const next of staticNeighbors[current]) {
      if (
        previous[next] !== -2 ||
        !walkable[next] ||
        closed.some((door) => blockedByDoor(nodes[current], nodes[next], door))
      )
        continue;
      previous[next] = current;
      queue.push(next);
    }
  }
  if (previous[end] === -2) return null;
  if (Math.hypot(nodes[start].x - from.x, nodes[start].y - from.y) > 0.5)
    return nodes[start];
  let next = end;
  while (previous[next] !== start && previous[next] !== -1)
    next = previous[next];
  return nodes[next];
}
