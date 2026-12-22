import { describe, expect, it } from "vitest";
import {
  closedHouseDoorSegments,
  houseDoors,
  initialHouseDoorStates,
  nearbyHouseDoor,
  resolveHouseDoorPosition,
  toggleHouseDoor,
} from "../apps/game/src/house-doors";
import { hasLineOfSight } from "../apps/game/src/line-of-sight";

describe("independent house doors", () => {
  it("starts all six doors open and chooses the nearest reachable door", () => {
    const states = initialHouseDoorStates(houseDoors);
    expect(Object.keys(states)).toHaveLength(6);
    expect(closedHouseDoorSegments(houseDoors, states, 0)).toEqual([]);
    expect(nearbyHouseDoor(houseDoors, { x: 2460, y: 1800 }, 60)?.id).toBe(
      "space",
    );
    expect(nearbyHouseDoor(houseDoors, { x: 0, y: 0 }, 60)).toBeUndefined();
    expect(() => nearbyHouseDoor(houseDoors, { x: NaN, y: 0 }, 60)).toThrow();
  });

  it("locks reversal during transition, closes only the requested door and opens immediately", () => {
    const initial = initialHouseDoorStates(houseDoors);
    const closing = toggleHouseDoor(initial, "space", 0);
    expect(toggleHouseDoor(closing, "space", 0.5)).toBe(closing);
    const pointA = { x: 2450, y: 1800 };
    const pointB = { x: 2475, y: 1800 };
    expect(
      hasLineOfSight(
        pointA,
        pointB,
        closedHouseDoorSegments(houseDoors, closing, 0.999),
      ),
    ).toBe(true);
    expect(
      hasLineOfSight(
        pointA,
        pointB,
        closedHouseDoorSegments(houseDoors, closing, 1),
      ),
    ).toBe(false);
    expect(closedHouseDoorSegments(houseDoors, closing, 1)).toHaveLength(1);
    const opening = toggleHouseDoor(closing, "space", 1);
    expect(
      hasLineOfSight(
        pointA,
        pointB,
        closedHouseDoorSegments(houseDoors, opening, 1),
      ),
    ).toBe(true);
    expect(toggleHouseDoor(opening, "space", 1.5)).toBe(opening);
    const second = toggleHouseDoor(opening, "office", 1.5);
    expect(second.office.kind).toBe("closing");
    expect(second.space.kind).toBe("opening");
  });

  it("applies the tie offset for vertical and horizontal doors", () => {
    expect(
      resolveHouseDoorPosition(houseDoors[1], { x: 2464, y: 1400 }),
    ).toEqual({ x: 2464, y: 1400 });
    expect(
      resolveHouseDoorPosition(houseDoors[1], { x: 2464, y: 1800 }),
    ).toEqual({ x: 2464.0001, y: 1800.0001 });
    expect(
      resolveHouseDoorPosition(houseDoors[0], { x: 1800, y: 728 }),
    ).toEqual({ x: 1800.0001, y: 728.0001 });
    expect(
      resolveHouseDoorPosition(houseDoors[0], { x: 1800, y: 727 }),
    ).toEqual({ x: 1800, y: 727 });
    expect(() =>
      toggleHouseDoor(initialHouseDoorStates(houseDoors), "missing", 0),
    ).toThrow();
  });
});
