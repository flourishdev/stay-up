import { describe, expect, it } from "vitest";
import { hasLineOfSight } from "../apps/game/src/line-of-sight";
import { visibilityPolygon } from "../apps/game/src/visibility-polygon";
import type { Point } from "../apps/game/src/map-geometry";

function contains(polygon: Point[], point: Point): boolean {
  let inside = false;
  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
    const a = polygon[i];
    const b = polygon[j];
    if (
      a.y > point.y !== b.y > point.y &&
      point.x < ((b.x - a.x) * (point.y - a.y)) / (b.y - a.y) + a.x
    )
      inside = !inside;
  }
  return inside;
}

describe("visual visibility polygon", () => {
  it("accounts for a wall extending beyond the viewport", () => {
    const viewport = { x: 0, y: 0, width: 100, height: 100 };
    const viewer = { x: 10, y: 10 };
    const blockers = [{ x: 40, y: -20, width: 0, height: 75 }];
    const polygon = visibilityPolygon(viewer, viewport, blockers);
    for (const point of [
      { x: 80, y: 20 },
      { x: 30, y: 80 },
      { x: 70, y: 90 },
    ])
      expect(contains(polygon, point)).toBe(
        hasLineOfSight(viewer, point, blockers),
      );
  });
  it("matches line of sight around walls, open doorways and furniture", () => {
    const viewport = { x: 0, y: 0, width: 200, height: 120 };
    const blockers = [
      { x: 100, y: 0, width: 0, height: 40 },
      { x: 100, y: 80, width: 0, height: 40 },
      { x: 140, y: 35, width: 25, height: 30 },
    ];
    const viewer = { x: 40, y: 60 };
    const polygon = visibilityPolygon(viewer, viewport, blockers);
    for (const point of [
      { x: 80, y: 60 },
      { x: 120, y: 60 },
      { x: 160, y: 60 },
      { x: 180, y: 20 },
      { x: 180, y: 100 },
      { x: 120, y: 95 },
    ])
      expect(contains(polygon, point)).toBe(
        hasLineOfSight(viewer, point, blockers),
      );
  });

  it("agrees with exact sight across the playable map at representative points", async () => {
    const { tagSightBlockers } = await import("../apps/game/src/tag-world");
    const viewport = { x: 400, y: 138, width: 750, height: 332 };
    for (const viewer of [
      { x: 500, y: 200 },
      { x: 700, y: 305 },
      { x: 900, y: 400 },
    ]) {
      const polygon = visibilityPolygon(viewer, viewport, tagSightBlockers);
      for (let x = 411; x < 1140; x += 29) {
        for (let y = 149; y < 465; y += 23) {
          const target = { x, y };
          expect(
            contains(polygon, target),
            `${viewer.x},${viewer.y} -> ${x},${y}`,
          ).toBe(hasLineOfSight(viewer, target, tagSightBlockers));
        }
      }
    }
  });
});
