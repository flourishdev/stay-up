import { describe, expect, it } from "vitest";
import { hasLineOfSight } from "../apps/game/src/line-of-sight";
import {
  closedTagSightBlockers,
  moveInTagWorld,
  tagSightBlockers,
} from "../apps/game/src/tag-world";

describe("two-room tag geometry", () => {
  it("blocks movement and sight across the closed doorway while allowing either occupant to exit", () => {
    expect(moveInTagWorld({ x: 700, y: 305 }, { x: 1, y: 0 }, 1, true).x).toBe(
      741,
    );
    expect(moveInTagWorld({ x: 800, y: 305 }, { x: -1, y: 0 }, 1, true).x).toBe(
      759,
    );
    expect(
      hasLineOfSight(
        { x: 700, y: 305 },
        { x: 800, y: 305 },
        closedTagSightBlockers,
      ),
    ).toBe(false);
    expect(
      moveInTagWorld({ x: 749, y: 305 }, { x: -1, y: 0 }, 0.1, true).x,
    ).toBeLessThan(749);
    expect(
      moveInTagWorld({ x: 749, y: 305 }, { x: 1, y: 0 }, 0.1, true).x,
    ).toBeLessThan(750);
    expect(
      moveInTagWorld({ x: 751, y: 305 }, { x: 1, y: 0 }, 0.1, true).x,
    ).toBeGreaterThan(751);
    expect(
      moveInTagWorld({ x: 751, y: 305 }, { x: -1, y: 0 }, 0.1, true).x,
    ).toBeGreaterThan(750);
  });
  it("allows crossing the doorway but blocks the adjoining wall even on long steps", () => {
    expect(
      moveInTagWorld({ x: 700, y: 305 }, { x: 1, y: 0 }, 1).x,
    ).toBeGreaterThan(750);
    expect(moveInTagWorld({ x: 700, y: 220 }, { x: 1, y: 0 }, 10).x).toBe(741);
    expect(moveInTagWorld({ x: 800, y: 220 }, { x: -1, y: 0 }, 10).x).toBe(759);
  });
  it("sees through the open doorway but not through the shared wall", () => {
    expect(
      hasLineOfSight({ x: 700, y: 305 }, { x: 800, y: 305 }, tagSightBlockers),
    ).toBe(true);
    expect(
      hasLineOfSight({ x: 700, y: 220 }, { x: 800, y: 220 }, tagSightBlockers),
    ).toBe(false);
  });
  it("blocks sight and movement at second-room wardrobes while leaving nearby paths open", () => {
    expect(
      hasLineOfSight({ x: 930, y: 240 }, { x: 1100, y: 240 }, tagSightBlockers),
    ).toBe(false);
    expect(
      hasLineOfSight({ x: 930, y: 300 }, { x: 1100, y: 300 }, tagSightBlockers),
    ).toBe(true);
    expect(moveInTagWorld({ x: 930, y: 240 }, { x: 1, y: 0 }, 2).x).toBe(951);
    expect(
      hasLineOfSight(
        { x: 1220, y: 335 },
        { x: 1390, y: 335 },
        tagSightBlockers,
      ),
    ).toBe(false);
  });
});
