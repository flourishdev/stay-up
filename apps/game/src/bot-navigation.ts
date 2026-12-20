import { childRadius, furniture, type Point } from "./bedroom";
import { moveInTagWorld, tagBounds } from "./tag-world";

const step = 20;
const minX = tagBounds.x + childRadius + 1;
const minY = tagBounds.y + childRadius + 1;
const columns = Math.floor((tagBounds.width - 2 * childRadius - 2) / step) + 1;
const rows = Math.floor((tagBounds.height - 2 * childRadius - 2) / step) + 1;

function clear(point: Point): boolean {
  return Object.values(furniture).every(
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

function reachable(from: Point, to: Point): boolean {
  const x = moveInTagWorld(
    from,
    { x: Math.sign(to.x - from.x), y: 0 },
    Math.abs(to.x - from.x) / 165,
  );
  const y = moveInTagWorld(
    x,
    { x: 0, y: Math.sign(to.y - from.y) },
    Math.abs(to.y - from.y) / 165,
  );
  return Math.abs(y.x - to.x) < 0.001 && Math.abs(y.y - to.y) < 0.001;
}

/** Find a deterministic waypoint around furniture; return null when no route exists. */
export function nextBotWaypoint(from: Point, target: Point): Point | null {
  if (!clear(from) || !clear(target)) return null;
  const all = Array.from({ length: columns * rows }, (_, i) => i).filter((i) =>
    clear(node(i)),
  );
  const nearest = (point: Point) =>
    all
      .filter((i) => reachable(point, node(i)))
      .sort(
        (a, b) =>
          Math.hypot(node(a).x - point.x, node(a).y - point.y) -
            Math.hypot(node(b).x - point.x, node(b).y - point.y) || a - b,
      )[0];
  const start = nearest(from);
  const end = nearest(target);
  if (start === undefined || end === undefined) return null;
  const queue = [start];
  const previous = new Map<number, number | null>([[start, null]]);
  for (let at = 0; at < queue.length && !previous.has(end); at++) {
    const current = queue[at];
    const col = current % columns;
    const row = Math.floor(current / columns);
    for (const [dx, dy] of [
      [1, 0],
      [0, 1],
      [-1, 0],
      [0, -1],
    ]) {
      const x = col + dx;
      const y = row + dy;
      if (x < 0 || x >= columns || y < 0 || y >= rows) continue;
      const next = y * columns + x;
      if (
        !previous.has(next) &&
        clear(node(next)) &&
        reachable(node(current), node(next))
      ) {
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
  return reachable(from, node(next)) ? node(next) : node(start);
}
