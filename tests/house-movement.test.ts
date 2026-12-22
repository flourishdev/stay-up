import { describe, expect, it } from "vitest";
import {
  resolveClosingHouseDoor,
  houseMovementSolids,
  moveInHouse,
} from "../apps/game/src/house-movement";
import {
  initialHouseDoorStates,
  resolveHouseDoorPosition,
  toggleHouseDoor,
  type HouseDoor,
} from "../apps/game/src/house-doors";
import type { HouseGeometry } from "../apps/game/src/house-geometry";

const house: HouseGeometry = {
  width: 100,
  height: 100,
  floors: [{ x: 0, y: 0, width: 100, height: 100 }],
  furniture: [
    {
      id: "box",
      bounds: { x: 65, y: 65, width: 10, height: 10 },
      blocksMovement: true,
      blocksSight: false,
    },
  ],
  standingPoints: [],
};
const doors: HouseDoor[] = [
  { id: "vertical", start: { x: 50, y: 20 }, end: { x: 50, y: 80 } },
  { id: "horizontal", start: { x: 10, y: 40 }, end: { x: 40, y: 40 } },
];
const solids = houseMovementSolids(house);
const open = initialHouseDoorStates(doors);
const move = (
  position: { x: number; y: number },
  displacement: { x: number; y: number },
  states = open,
  now = 0,
) => moveInHouse(house, solids, doors, states, position, displacement, 2, now);

describe("house swept movement", () => {
  it("guides a player around the kitchen doorway edge without changing the footprint", async () => {
    const { houseGeometry } = await import("../apps/game/src/house-geometry");
    const { houseDoors } = await import("../apps/game/src/house-doors");
    const solids = houseMovementSolids(houseGeometry);
    const states = initialHouseDoorStates(houseDoors);
    expect(
      moveInHouse(
        houseGeometry,
        solids,
        houseDoors,
        states,
        { x: 1960, y: 2810 },
        { x: 5, y: 0 },
        24,
        0,
      ),
    ).toEqual({ x: 1960, y: 2810 });
    let position = { x: 1960, y: 2810 };
    for (let i = 0; i < 20; i++) {
      position = moveInHouse(
        houseGeometry,
        solids,
        houseDoors,
        states,
        position,
        { x: 5, y: 0 },
        24,
        0,
        true,
      );
    }
    expect(position.x).toBeGreaterThan(1984);
    expect(position.y).toBeLessThanOrEqual(2800);
  });

  it("assists either direction through a floor opening without bypassing its closed door", () => {
    const corridor: HouseGeometry = {
      width: 200,
      height: 100,
      floors: [
        { x: 0, y: 0, width: 100, height: 100 },
        { x: 100, y: 30, width: 100, height: 40 },
      ],
      furniture: [],
      standingPoints: [],
    };
    const wall = houseMovementSolids(corridor);
    const doorway: HouseDoor[] = [
      { id: "opening", start: { x: 100, y: 30 }, end: { x: 100, y: 70 } },
    ];
    const states = initialHouseDoorStates(doorway);
    for (const [start, dx] of [
      [{ x: 90, y: 65 }, 4],
      [{ x: 110, y: 55 }, -4],
    ] as const) {
      let position = start;
      for (let i = 0; i < 10; i++)
        position = moveInHouse(
          corridor,
          wall,
          doorway,
          states,
          position,
          { x: dx, y: 0 },
          10,
          0,
          true,
        );
      expect(dx > 0 ? position.x > 100 : position.x < 100).toBe(true);
      expect(position.y).toBeLessThanOrEqual(60);
    }
    const closed = toggleHouseDoor(states, "opening", 0);
    const blocked = moveInHouse(
      corridor,
      wall,
      doorway,
      closed,
      { x: 90, y: 65 },
      { x: 4, y: 0 },
      10,
      1,
      true,
    );
    expect(blocked).toEqual({ x: 90, y: 65 });
  });

  it("does not slide around a closed door, furniture, or the middle of a wall", () => {
    const wallSolids = [...solids, { x: 50, y: 80, width: 0, height: 20 }];
    const closed = toggleHouseDoor(open, "vertical", 0);
    expect(
      moveInHouse(
        house,
        wallSolids,
        doors,
        closed,
        { x: 48, y: 79 },
        { x: 5, y: 0 },
        2,
        1,
        true,
      ),
    ).toEqual({ x: 48, y: 79 });
    expect(move({ x: 63, y: 70 }, { x: 5, y: 0 })).toEqual({ x: 63, y: 70 });
    expect(move({ x: 2, y: 50 }, { x: -5, y: 0 })).toEqual({ x: 2, y: 50 });
  });
  it("keeps centered occupants clear at the far end of every actual door", async () => {
    const { houseGeometry } = await import("../apps/game/src/house-geometry");
    const { houseDoors } = await import("../apps/game/src/house-doors");
    const staticSolids = houseMovementSolids(houseGeometry);
    const states = initialHouseDoorStates(houseDoors);
    for (const door of houseDoors) {
      const vertical = door.start.x === door.end.x;
      const point = vertical
        ? { x: door.start.x, y: door.end.y - 24 }
        : { x: door.end.x - 24, y: door.start.y };
      expect(() =>
        moveInHouse(
          houseGeometry,
          staticSolids,
          houseDoors,
          states,
          point,
          { x: 0, y: 0 },
          24,
          0,
        ),
      ).not.toThrow();
      const resolved = resolveClosingHouseDoor(
        houseGeometry,
        staticSolids,
        door,
        point,
        24,
      );
      const closed = toggleHouseDoor(states, door.id, 0);
      expect(() =>
        moveInHouse(
          houseGeometry,
          staticSolids,
          houseDoors,
          closed,
          resolved,
          { x: 0, y: 0 },
          24,
          1,
        ),
      ).not.toThrow();
    }
  });
  it("rejects starts inside static walls or furniture", () => {
    expect(() => move({ x: 0, y: 10 }, { x: -10, y: 0 })).toThrow();
    expect(() => move({ x: 66, y: 70 }, { x: 30, y: 0 })).toThrow();
  });
  it("stops at exterior walls and furniture, including large movement steps", () => {
    expect(move({ x: 10, y: 10 }, { x: -100, y: 0 })).toEqual({ x: 2, y: 10 });
    expect(move({ x: 60, y: 70 }, { x: 30, y: 0 })).toEqual({ x: 63, y: 70 });
  });

  it("blocks only fully closed doors and allows immediate passage on opening", () => {
    const closing = toggleHouseDoor(open, "vertical", 0);
    expect(move({ x: 40, y: 30 }, { x: 20, y: 0 }, closing, 0.9).x).toBe(60);
    expect(move({ x: 40, y: 30 }, { x: 20, y: 0 }, closing, 1).x).toBe(48);
    const opening = toggleHouseDoor(closing, "vertical", 1);
    expect(move({ x: 40, y: 30 }, { x: 20, y: 0 }, opening, 1).x).toBe(60);
    const horizontal = toggleHouseDoor(open, "horizontal", 0);
    expect(move({ x: 20, y: 30 }, { x: 0, y: 20 }, horizontal, 1).y).toBe(38);
  });

  it("lets an occupant escape only to its assigned side", () => {
    const closed = toggleHouseDoor(open, "vertical", 0);
    const position = resolveHouseDoorPosition(doors[0], { x: 50, y: 30 });
    expect(move(position, { x: -10, y: 0 }, closed, 1).x).toBeGreaterThan(50);
    expect(move(position, { x: 10, y: 0 }, closed, 1).x).toBeGreaterThan(51);
    expect(() => move({ x: 50, y: 30 }, { x: 1, y: 0 }, closed, 1)).toThrow();
  });
});
