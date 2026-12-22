import { describe, expect, it } from "vitest";
import {
  houseGeometry,
  houseFloorBoundary,
  houseMovementObstacles,
  houseSightBlockers,
  isOnHouseFloor,
  readHouseFurniture,
  validateHouseGeometry,
} from "../apps/game/src/house-geometry";
import { hasLineOfSight } from "../apps/game/src/line-of-sight";

describe("Korben house source geometry", () => {
  it("validates the supplied floor union, furniture and standing positions", () => {
    expect(() => validateHouseGeometry(houseGeometry)).not.toThrow();
    expect(houseGeometry.furniture).toHaveLength(24);
    expect(houseGeometry.standingPoints).toHaveLength(24);
    expect(isOnHouseFloor(houseGeometry, { x: 1594, y: 2720 })).toBe(true);
    expect(isOnHouseFloor(houseGeometry, { x: 0, y: 0 })).toBe(false);
    expect(isOnHouseFloor(houseGeometry, { x: NaN, y: 0 })).toBe(false);
  });

  it("keeps opaque cover and movement-only furniture separate", () => {
    const sofa = houseGeometry.furniture.find((item) => item.id === "sofa")!;
    const bed = houseGeometry.furniture.find(
      (item) => item.id === "space-bed",
    )!;
    const across = (box: typeof sofa.bounds) =>
      [
        { x: box.x - 1, y: box.y + box.height / 2 },
        { x: box.x + box.width + 1, y: box.y + box.height / 2 },
      ] as const;
    expect(houseMovementObstacles(houseGeometry)).toContainEqual(sofa.bounds);
    expect(houseMovementObstacles(houseGeometry)).toContainEqual(bed.bounds);
    expect(
      hasLineOfSight(...across(sofa.bounds), houseSightBlockers(houseGeometry)),
    ).toBe(false);
    expect(
      hasLineOfSight(...across(bed.bounds), houseSightBlockers(houseGeometry)),
    ).toBe(true);
  });

  it("rejects malformed boxes, duplicate furniture and invalid standing points", () => {
    expect(() =>
      readHouseFurniture([
        { id: "bad", blocksMovement: true, blocksSight: true },
      ]),
    ).toThrow();
    expect(() => readHouseFurniture([{ id: "bad" }])).toThrow();
    expect(() =>
      validateHouseGeometry({
        ...houseGeometry,
        floors: [{ x: 0, y: 0, width: -1, height: 1 }],
      }),
    ).toThrow();
    const solid = houseGeometry.furniture[0];
    expect(() =>
      validateHouseGeometry({
        ...houseGeometry,
        standingPoints: [
          { id: solid.id, x: solid.bounds.x + 1, y: solid.bounds.y + 1 },
        ],
      }),
    ).toThrow();
    expect(() =>
      validateHouseGeometry({
        ...houseGeometry,
        furniture: [houseGeometry.furniture[0], houseGeometry.furniture[0]],
      }),
    ).toThrow();
    expect(() =>
      validateHouseGeometry({
        ...houseGeometry,
        standingPoints: [{ id: "missing", x: 0, y: 0 }],
      }),
    ).toThrow();
  });

  it("derives exterior walls without blocking overlapping floor seams", () => {
    const fixture = {
      width: 30,
      height: 20,
      floors: [
        { x: 0, y: 0, width: 20, height: 10 },
        { x: 10, y: 0, width: 20, height: 10 },
      ],
      furniture: [],
      standingPoints: [],
    };
    const walls = houseFloorBoundary(fixture);
    expect(hasLineOfSight({ x: 5, y: 5 }, { x: 25, y: 5 }, walls)).toBe(true);
    expect(hasLineOfSight({ x: 5, y: 5 }, { x: 5, y: 15 }, walls)).toBe(false);
    expect(houseFloorBoundary(houseGeometry).length).toBeGreaterThan(0);
  });

  it("preserves travel through a vertical T-junction while blocking the outside", () => {
    const fixture = {
      width: 30,
      height: 30,
      floors: [
        { x: 0, y: 0, width: 30, height: 10 },
        { x: 10, y: 10, width: 10, height: 20 },
      ],
      furniture: [],
      standingPoints: [],
    };
    const walls = houseFloorBoundary(fixture);
    expect(hasLineOfSight({ x: 15, y: 5 }, { x: 15, y: 25 }, walls)).toBe(true);
    expect(hasLineOfSight({ x: 5, y: 5 }, { x: 5, y: 15 }, walls)).toBe(false);
  });
});
