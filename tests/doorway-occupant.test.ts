import { describe, expect, it } from "vitest";
import { resolveDoorwayOccupant } from "../apps/game/src/doorway-occupant";
import type { MultiRoomMap } from "../apps/game/src/multi-room-map";

function map(horizontal: boolean, reverse: boolean): MultiRoomMap {
  const a = { id: "a", bounds: { x: 0, y: 0, width: 100, height: 100 } };
  const b = {
    id: "b",
    bounds: {
      x: horizontal ? 0 : 100,
      y: horizontal ? 100 : 0,
      width: 100,
      height: 100,
    },
  };
  return {
    rooms: reverse ? [b, a] : [a, b],
    doorways: [
      {
        id: "door",
        rooms: reverse ? ["b", "a"] : ["a", "b"],
        start: horizontal ? { x: 30, y: 100 } : { x: 100, y: 30 },
        end: horizontal ? { x: 70, y: 100 } : { x: 100, y: 70 },
        state: "closed",
      },
    ],
    movementObstacles: [],
    sightBlockers: [],
  };
}

describe("doorway occupant assignment", () => {
  it.each([false, true])(
    "assigns both sides and exact ties for horizontal=%s",
    (horizontal) => {
      for (const reverse of [false, true]) {
        const world = map(horizontal, reverse);
        const point = (normal: number) =>
          horizontal ? { x: 50, y: normal } : { x: normal, y: 50 };
        expect(resolveDoorwayOccupant(world, "door", point(99.9))).toEqual({
          roomId: "a",
          position: point(99.9),
        });
        expect(resolveDoorwayOccupant(world, "door", point(100.1))).toEqual({
          roomId: "b",
          position: point(100.1),
        });
        const centered = point(100);
        expect(resolveDoorwayOccupant(world, "door", centered)).toEqual({
          roomId: "b",
          position: { x: centered.x + 0.0001, y: centered.y + 0.0001 },
        });
        expect(centered).toEqual(point(100));
      }
    },
  );
  it("rejects unknown doors and invalid positions or maps", () => {
    const world = map(false, false);
    expect(() =>
      resolveDoorwayOccupant(world, "missing", { x: 100, y: 50 }),
    ).toThrow("Unknown doorway");
    expect(() =>
      resolveDoorwayOccupant(world, "door", { x: NaN, y: 50 }),
    ).toThrow(RangeError);
    expect(() =>
      resolveDoorwayOccupant({ ...world, rooms: [] }, "door", {
        x: 100,
        y: 50,
      }),
    ).toThrow();
  });
  it("rejects a centered tie when the requested offset is not representable", () => {
    const base = 2 ** 53;
    const world = map(false, false);
    const shifted = {
      ...world,
      rooms: world.rooms.map((room) => ({
        ...room,
        bounds: { ...room.bounds, x: room.bounds.x + base },
      })),
      doorways: world.doorways.map((door) => ({
        ...door,
        start: { ...door.start, x: door.start.x + base },
        end: { ...door.end, x: door.end.x + base },
      })),
    };
    expect(() =>
      resolveDoorwayOccupant(shifted, "door", { x: base + 100, y: 50 }),
    ).toThrow(RangeError);
  });
});
