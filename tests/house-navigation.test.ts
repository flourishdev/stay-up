import { describe, expect, it } from "vitest";
import {
  initialHouseDoorStates,
  houseDoors,
  toggleHouseDoor,
} from "../apps/game/src/house-doors";
import { nextHouseWaypoint } from "../apps/game/src/house-navigation";

describe("house bot navigation", () => {
  it("finds a waypoint to another room when the doorway is open", () => {
    const states = initialHouseDoorStates(houseDoors);
    expect(
      nextHouseWaypoint({ x: 2425, y: 1800 }, { x: 2550, y: 1800 }, states, 0),
    ).not.toBeNull();
  });
  it("does not cross a closed door, and rejects invalid destinations", () => {
    const states = toggleHouseDoor(
      initialHouseDoorStates(houseDoors),
      "space",
      0,
    );
    expect(
      nextHouseWaypoint({ x: 2425, y: 1800 }, { x: 2550, y: 1800 }, states, 1),
    ).toBeNull();
    expect(
      nextHouseWaypoint({ x: 2425, y: 1800 }, { x: 0, y: 0 }, states, 1),
    ).toBeNull();
  });
  it("does not return its own node when an off-grid destination is blocked", () => {
    const states = initialHouseDoorStates(houseDoors);
    expect(
      nextHouseWaypoint({ x: 2856, y: 1560 }, { x: 2840, y: 1544 }, states, 0),
    ).toBeNull();
  });
});
