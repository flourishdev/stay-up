import { describe, expect, it } from "vitest";
import { hasLineOfSight } from "../apps/game/src/line-of-sight";
import { moveInTagWorld, tagSightBlockers } from "../apps/game/src/tag-world";

describe("two-room tag geometry", () => {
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
});
