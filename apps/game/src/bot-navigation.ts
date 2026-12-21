import { childRadius, type Point } from "./bedroom";
import { moveInTagWorld, tagBounds, tagWorld } from "./tag-world";

const step = 20;
const minX = tagBounds.x + childRadius + 1;
const minY = tagBounds.y + childRadius + 1;
const columns = Math.floor((tagBounds.width - 2 * childRadius - 2) / step) + 1;
const rows = Math.floor((tagBounds.height - 2 * childRadius - 2) / step) + 1;

function clear(point: Point): boolean {
  return tagWorld.movementObstacles.every(
    (box) =>
      point.x <= box.x - childRadius ||
      point.x >= box.x + box.width + childRadius ||
      point.y <= box.y - childRadius ||
      point.y >= box.y + box.height + childRadius,
  );
}

function node(index: number): Point {
  return {
    x: minX + (index % columns) * step,
    y: minY + Math.floor(index / columns) * step,
  };
}

function reachable(from: Point, to: Point, closed = false): boolean {
  const x = moveInTagWorld(
    from,
    { x: Math.sign(to.x - from.x), y: 0 },
    Math.abs(to.x - from.x) / 165,
    closed,
  );
  const y = moveInTagWorld(
    x,
    { x: 0, y: Math.sign(to.y - from.y) },
    Math.abs(to.y - from.y) / 165,
    closed,
  );
  return Math.abs(y.x - to.x) < 0.001 && Math.abs(y.y - to.y) < 0.001;
}

// The local tag map is static, so its walkable nodes and connections need
// calculating only once rather than for every bot on every frame.
const nodes = Array.from({ length: columns * rows }, (_, i) => node(i));
const walkable = nodes.map(clear);
const buildNeighbours = (closed: boolean) =>
  nodes.map((point, index) => {
    if (!walkable[index]) return [];
    const col = index % columns;
    const row = Math.floor(index / columns);
    return [
      [1, 0],
      [0, 1],
      [-1, 0],
      [0, -1],
    ].flatMap(([dx, dy]) => {
      const x = col + dx;
      const y = row + dy;
      if (x < 0 || x >= columns || y < 0 || y >= rows) return [];
      const next = y * columns + x;
      return walkable[next] && reachable(point, nodes[next], closed)
        ? [next]
        : [];
    });
  });
const openNeighbours = buildNeighbours(false);
const closedNeighbours = buildNeighbours(true);

/** Find a deterministic waypoint around furniture; return null when no route exists. */
export function nextBotWaypoint(
  from: Point,
  target: Point,
  closed = false,
): Point | null {
  if (!clear(from) || !clear(target)) return null;
  const nearest = (point: Point) => {
    let best: number | undefined;
    let bestDistance = Infinity;
    for (let i = 0; i < nodes.length; i++) {
      if (!walkable[i]) continue;
      const distance =
        (nodes[i].x - point.x) ** 2 + (nodes[i].y - point.y) ** 2;
      if (distance < bestDistance && reachable(point, nodes[i], closed)) {
        best = i;
        bestDistance = distance;
      }
    }
    return best;
  };
  const start = nearest(from);
  const end = nearest(target);
  if (start === undefined || end === undefined) return null;
  const queue = [start];
  const previous = new Map<number, number | null>([[start, null]]);
  for (let at = 0; at < queue.length && !previous.has(end); at++) {
    const current = queue[at];
    for (const next of (closed ? closedNeighbours : openNeighbours)[current]) {
      if (!previous.has(next)) {
        previous.set(next, current);
        queue.push(next);
      }
    }
  }
  if (!previous.has(end)) return null;
  let next = end;
  let parent = previous.get(next);
  while (parent !== undefined && parent !== null && parent !== start) {
    next = parent;
    parent = previous.get(next);
  }
  if (start === end) return target;
  return reachable(from, node(next), closed) ? node(next) : node(start);
}
