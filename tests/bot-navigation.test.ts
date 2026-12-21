import { describe, expect, it } from "vitest";
import { nextBotWaypoint } from "../apps/game/src/bot-navigation";
import { moveChild } from "../apps/game/src/bedroom";
import { moveInTagWorld } from "../apps/game/src/tag-world";

describe("bot navigation", () => {
  it("does not route across the doorway while it is closed", () => {
    expect(
      nextBotWaypoint({ x: 700, y: 305 }, { x: 800, y: 305 }, true),
    ).toBeNull();
    expect(
      nextBotWaypoint({ x: 700, y: 305 }, { x: 800, y: 305 }, false),
    ).not.toBeNull();
  });
  it("finds a route through the doorway to the second room", () => {
    const goal = { x: 900, y: 305 };
    let position = { x: 700, y: 220 };
    for (
      let i = 0;
      i < 400 && Math.hypot(position.x - goal.x, position.y - goal.y) > 10;
      i++
    ) {
      const next = nextBotWaypoint(position, goal);
      expect(next).not.toBeNull();
      if (!next) break;
      const dx = next.x - position.x,
        dy = next.y - position.y;
      const distance = Math.hypot(dx, dy);
      const nextPosition = moveInTagWorld(
        position,
        { x: dx / distance, y: dy / distance },
        Math.min(distance / 165, 0.05),
      );
      expect(
        nextPosition.x !== position.x || nextPosition.y !== position.y,
      ).toBe(true);
      position = nextPosition;
    }
    expect(Math.hypot(position.x - goal.x, position.y - goal.y)).toBeLessThan(
      10,
    );
  });
  it("finds a repeatable route around the bed using valid movement", () => {
    const target = { x: 216, y: 190 };
    let position = { x: 216, y: 340 };
    for (
      let i = 0;
      i < 300 && Math.hypot(position.x - target.x, position.y - target.y) > 10;
      i++
    ) {
      const next = nextBotWaypoint(position, target);
      expect(next).not.toBeNull();
      if (!next) break;
      const dx = next.x - position.x;
      const dy = next.y - position.y;
      const distance = Math.hypot(dx, dy);
      position = moveChild(
        position,
        { x: dx / distance, y: dy / distance },
        Math.min(distance / 165, 0.05),
      );
    }
    expect(
      Math.hypot(position.x - target.x, position.y - target.y),
    ).toBeLessThan(10);
    expect(nextBotWaypoint({ x: 216, y: 340 }, target)).toEqual(
      nextBotWaypoint({ x: 216, y: 340 }, target),
    );
  });

  it("rejects a target inside furniture", () => {
    expect(nextBotWaypoint({ x: 216, y: 340 }, { x: 200, y: 250 })).toBeNull();
    expect(nextBotWaypoint({ x: 900, y: 300 }, { x: 1000, y: 240 })).toBeNull();
  });
});
