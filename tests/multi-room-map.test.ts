import { describe, expect, it } from "vitest";
import { hasLineOfSight } from "../apps/game/src/line-of-sight";
import {
  mapSightBlockers,
  validateMultiRoomMap,
  type MultiRoomMap,
} from "../apps/game/src/multi-room-map";

const map: MultiRoomMap = {
  rooms: [
    { id: "a", bounds: { x: 0, y: 0, width: 10, height: 10 } },
    { id: "b", bounds: { x: 10, y: 0, width: 10, height: 10 } },
  ],
  doorways: [
    {
      id: "door",
      rooms: ["a", "b"],
      start: { x: 10, y: 3 },
      end: { x: 10, y: 7 },
      state: "open",
    },
  ],
  movementObstacles: [{ x: 3, y: 3, width: 1, height: 1 }],
  sightBlockers: [],
};

describe("multi-room map", () => {
  it("keeps narrow rooms visible through an open doorway without wall thickness spill", () => {
    const narrow: MultiRoomMap = {
      rooms: [
        { id: "a", bounds: { x: 0, y: 0, width: 10, height: 0.5 } },
        { id: "b", bounds: { x: 10, y: 0, width: 10, height: 0.5 } },
      ],
      doorways: [
        {
          id: "d",
          rooms: ["a", "b"],
          start: { x: 10, y: 0 },
          end: { x: 10, y: 0.5 },
          state: "open",
        },
      ],
      movementObstacles: [],
      sightBlockers: [],
    };
    expect(
      hasLineOfSight(
        { x: 5, y: 0.25 },
        { x: 15, y: 0.25 },
        mapSightBlockers(narrow),
      ),
    ).toBe(true);
  });

  it("handles partial shared walls and mixed doors at a three-room junction", () => {
    const junction: MultiRoomMap = {
      rooms: [
        { id: "hall", bounds: { x: 0, y: 0, width: 20, height: 10 } },
        { id: "left", bounds: { x: 0, y: 10, width: 10, height: 10 } },
        { id: "right", bounds: { x: 10, y: 10, width: 10, height: 10 } },
      ],
      doorways: [
        {
          id: "open",
          rooms: ["hall", "left"],
          start: { x: 3, y: 10 },
          end: { x: 7, y: 10 },
          state: "open",
        },
        {
          id: "closed",
          rooms: ["hall", "right"],
          start: { x: 13, y: 10 },
          end: { x: 17, y: 10 },
          state: "closed",
        },
      ],
      movementObstacles: [],
      sightBlockers: [],
    };
    const blockers = mapSightBlockers(junction);
    expect(hasLineOfSight({ x: 4, y: 5 }, { x: 6, y: 15 }, blockers)).toBe(
      true,
    );
    expect(hasLineOfSight({ x: 15, y: 5 }, { x: 15, y: 15 }, blockers)).toBe(
      false,
    );
    expect(hasLineOfSight({ x: 9, y: 5 }, { x: 9, y: 15 }, blockers)).toBe(
      false,
    );
  });
  it("accepts adjacent rooms and rejects invalid rooms and blockers", () => {
    expect(() => validateMultiRoomMap(map)).not.toThrow();
    expect(() =>
      validateMultiRoomMap({ ...map, rooms: [map.rooms[0], map.rooms[0]] }),
    ).toThrow();
    expect(() =>
      validateMultiRoomMap({
        ...map,
        rooms: [{ id: "", bounds: map.rooms[0].bounds }],
      }),
    ).toThrow();
    expect(() =>
      validateMultiRoomMap({
        ...map,
        rooms: [{ id: "a", bounds: { x: 0, y: 0, width: -1, height: 10 } }],
      }),
    ).toThrow();
    expect(() =>
      validateMultiRoomMap({
        ...map,
        sightBlockers: [{ x: 0, y: 0, width: Infinity, height: 1 }],
      }),
    ).toThrow();
    expect(() =>
      validateMultiRoomMap({
        ...map,
        rooms: [
          map.rooms[0],
          { id: "b", bounds: { x: 9, y: 0, width: 10, height: 10 } },
        ],
      }),
    ).toThrow();
  });

  it("rejects missing, same, nonadjacent and misaligned connections", () => {
    const door = map.doorways[0];
    for (const invalid of [
      { ...door, rooms: ["a", "missing"] as const },
      { ...door, rooms: ["a", "a"] as const },
      { ...door, start: { x: 11, y: 3 } },
      { ...door, end: { x: 10, y: 11 } },
      { ...door, end: door.start },
    ])
      expect(() =>
        validateMultiRoomMap({ ...map, doorways: [invalid] }),
      ).toThrow();
    expect(() =>
      validateMultiRoomMap({
        ...map,
        rooms: [
          map.rooms[0],
          { id: "b", bounds: { x: 11, y: 0, width: 10, height: 10 } },
        ],
      }),
    ).toThrow();
    expect(() =>
      validateMultiRoomMap({
        ...map,
        doorways: [door, { ...door, id: "other" }],
      }),
    ).toThrow();
  });

  it("opens a sight gap, closes it when the door is closed, and blocks adjoining wall", () => {
    const from = { x: 5, y: 5 },
      to = { x: 15, y: 5 };
    expect(hasLineOfSight(from, to, mapSightBlockers(map))).toBe(true);
    expect(
      hasLineOfSight({ x: 5, y: 2 }, { x: 15, y: 2 }, mapSightBlockers(map)),
    ).toBe(false);
    const closed: MultiRoomMap = {
      ...map,
      doorways: [{ ...map.doorways[0], state: "closed" }],
    };
    expect(hasLineOfSight(from, to, mapSightBlockers(closed))).toBe(false);
    expect(
      hasLineOfSight(
        from,
        to,
        mapSightBlockers({
          ...map,
          sightBlockers: [{ x: 12, y: 4, width: 1, height: 2 }],
        }),
      ),
    ).toBe(false);
  });

  it("handles horizontal shared walls and reversed doorway endpoints", () => {
    const rotated: MultiRoomMap = {
      ...map,
      rooms: [
        map.rooms[0],
        { id: "b", bounds: { x: 0, y: 10, width: 10, height: 10 } },
      ],
      doorways: [
        {
          id: "door",
          rooms: ["b", "a"],
          start: { x: 7, y: 10 },
          end: { x: 3, y: 10 },
          state: "open",
        },
      ],
    };
    expect(
      hasLineOfSight(
        { x: 5, y: 5 },
        { x: 5, y: 15 },
        mapSightBlockers(rotated),
      ),
    ).toBe(true);
    expect(
      hasLineOfSight(
        { x: 2, y: 5 },
        { x: 2, y: 15 },
        mapSightBlockers(rotated),
      ),
    ).toBe(false);
  });
});
