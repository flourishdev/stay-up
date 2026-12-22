import { describe, expect, it } from "vitest";
import { houseFleeWaypoint } from "../apps/game/src/house-bot-flee";
import {
  initialHouseDoorStates,
  houseDoors,
} from "../apps/game/src/house-doors";
import {
  canMoveHouseDirectly,
  nextHouseWaypoint,
} from "../apps/game/src/house-navigation";
import { houseStaticSightBlockers } from "../apps/game/src/house-visibility";
import { houseGeometry } from "../apps/game/src/house-geometry";

describe("house child bots", () => {
  it("runs away from a visible fairy using an actually reachable route", () => {
    const child = { x: 1400, y: 2810 },
      fairy = { x: 1530, y: 2810 };
    const states = initialHouseDoorStates(houseDoors);
    const waypoint = houseFleeWaypoint(
      child,
      fairy,
      houseStaticSightBlockers(houseGeometry),
      (target) =>
        canMoveHouseDirectly(child, target, states, 0)
          ? target
          : nextHouseWaypoint(child, target, states, 0),
    );
    expect(waypoint).not.toBeNull();
    expect(
      Math.hypot(waypoint!.x - fairy.x, waypoint!.y - fairy.y),
    ).toBeGreaterThan(130);
  });
  it("does not react through a wall or choose a step toward the fairy", () => {
    let calls = 0;
    const route = () => {
      calls++;
      return { x: 11, y: 10 };
    };
    expect(
      houseFleeWaypoint(
        { x: 10, y: 10 },
        { x: 30, y: 10 },
        [{ x: 20, y: 0, width: 0, height: 20 }],
        route,
      ),
    ).toBeNull();
    expect(calls).toBe(0);
    expect(
      houseFleeWaypoint({ x: 10, y: 10 }, { x: 30, y: 10 }, [], route),
    ).toBeNull();
    expect(calls).toBeGreaterThan(0);
    expect(
      houseFleeWaypoint({ x: 0, y: 0 }, { x: 10, y: 0 }, [], () => ({
        x: 1,
        y: 20,
      })),
    ).toBeNull();
  });
});
