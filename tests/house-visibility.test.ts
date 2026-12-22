import { describe, expect, it } from "vitest";
import { houseGeometry } from "../apps/game/src/house-geometry";
import { visibilityPolygon } from "../apps/game/src/visibility-polygon";
import {
  houseDoors,
  initialHouseDoorStates,
  toggleHouseDoor,
} from "../apps/game/src/house-doors";
import {
  clipHouseSightBlockers,
  houseActiveSightBlockers,
  houseCanSee,
  houseStaticSightBlockers,
} from "../apps/game/src/house-visibility";

describe("house sight and action geometry", () => {
  it("clips long wall segments to viewport boundaries", () => {
    expect(
      clipHouseSightBlockers([{ x: 100, y: -500, width: 0, height: 1000 }], {
        x: 0,
        y: 0,
        width: 200,
        height: 200,
      }),
    ).toEqual([{ x: 100, y: 0, width: 0, height: 200 }]);
    expect(
      clipHouseSightBlockers([{ x: 300, y: 0, width: 1, height: 1 }], {
        x: 0,
        y: 0,
        width: 200,
        height: 200,
      }),
    ).toEqual([]);
  });
  it("keeps visible pixels visible beside a wall extending beyond the camera", () => {
    const viewport = { x: 0, y: 0, width: 200, height: 200 };
    const wall = [{ x: 100, y: -500, width: 0, height: 1000 }];
    const polygon = visibilityPolygon(
      { x: 50, y: 100 },
      viewport,
      clipHouseSightBlockers(wall, viewport),
    );
    const point = { x: 75, y: 10 };
    let inside = false;
    for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
      const a = polygon[i],
        b = polygon[j];
      if (
        a.y > point.y !== b.y > point.y &&
        point.x < ((b.x - a.x) * (point.y - a.y)) / (b.y - a.y) + a.x
      )
        inside = !inside;
    }
    expect(inside).toBe(true);
  });
  it("blocks sight through orange but not cyan furniture", () => {
    const sofa = houseGeometry.furniture.find((item) => item.id === "sofa")!;
    const bed = houseGeometry.furniture.find(
      (item) => item.id === "space-bed",
    )!;
    for (const [item, visible] of [
      [sofa, false],
      [bed, true],
    ] as const) {
      const box = item.bounds;
      const from = { x: box.x - 1, y: box.y + box.height / 2 };
      const to = { x: box.x + box.width + 1, y: from.y };
      expect(
        houseCanSee(from, to, houseStaticSightBlockers(houseGeometry)),
      ).toBe(visible);
    }
  });
  it("switches sight only when the door is fully closed and immediately on opening", () => {
    const initial = initialHouseDoorStates(houseDoors);
    const closing = toggleHouseDoor(initial, "space", 0);
    const from = { x: 2440, y: 1800 },
      to = { x: 2490, y: 1800 };
    const staticBlockers = houseStaticSightBlockers(houseGeometry);
    expect(
      houseCanSee(
        from,
        to,
        houseActiveSightBlockers(staticBlockers, houseDoors, closing, 0.99),
      ),
    ).toBe(true);
    expect(
      houseCanSee(
        from,
        to,
        houseActiveSightBlockers(staticBlockers, houseDoors, closing, 1),
      ),
    ).toBe(false);
    const opening = toggleHouseDoor(closing, "space", 1);
    expect(
      houseCanSee(
        from,
        to,
        houseActiveSightBlockers(staticBlockers, houseDoors, opening, 1),
      ),
    ).toBe(true);
  });
});
