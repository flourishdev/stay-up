import type { Point, Rectangle } from "./map-geometry";

type Segment = readonly [Point, Point];

function edges(box: Rectangle): Segment[] {
  const a = { x: box.x, y: box.y };
  const b = { x: box.x + box.width, y: box.y };
  const c = { x: box.x + box.width, y: box.y + box.height };
  const d = { x: box.x, y: box.y + box.height };
  const segments: Segment[] = [
    [a, b],
    [b, c],
    [c, d],
    [d, a],
  ];
  return segments.filter(
    ([start, end]) => start.x !== end.x || start.y !== end.y,
  );
}

/** Visual-only visibility polygon. The viewer must be inside the viewport. */
export function visibilityPolygon(
  viewer: Point,
  viewport: Rectangle,
  blockers: readonly Rectangle[],
): Point[] {
  const segments = [...edges(viewport), ...blockers.flatMap(edges)];
  const angles = segments.flatMap(([a, b]) =>
    [a, b].flatMap((point) => {
      const angle = Math.atan2(point.y - viewer.y, point.x - viewer.x);
      return [angle - 0.000001, angle, angle + 0.000001];
    }),
  );
  return angles
    .sort((a, b) => a - b)
    .map((angle) => {
      const dx = Math.cos(angle);
      const dy = Math.sin(angle);
      let nearest = Infinity;
      for (const [a, b] of segments) {
        const sx = b.x - a.x;
        const sy = b.y - a.y;
        const denominator = dx * sy - dy * sx;
        if (Math.abs(denominator) < 1e-12) continue;
        const ax = a.x - viewer.x;
        const ay = a.y - viewer.y;
        const distance = (ax * sy - ay * sx) / denominator;
        const position = (ax * dy - ay * dx) / denominator;
        if (
          distance >= 0 &&
          position >= 0 &&
          position <= 1 &&
          distance < nearest
        )
          nearest = distance;
      }
      return { x: viewer.x + dx * nearest, y: viewer.y + dy * nearest };
    });
}
