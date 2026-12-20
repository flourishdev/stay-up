import { describe, expect, it } from "vitest";
import { nextBotWaypoint } from "../apps/game/src/bot-navigation";
import { moveChild } from "../apps/game/src/bedroom";

describe("bot navigation", () => {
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
  });
});
