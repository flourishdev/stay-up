import { describe, expect, it } from "vitest";
import { attemptHouseTag, startHouseTag } from "../apps/game/src/house-tag";
import { houseCanSee } from "../apps/game/src/house-visibility";

describe("house fairy tag", () => {
  it("starts the approved kitchen free-play positions", () => {
    expect(startHouseTag(3).participants).toHaveLength(4);
    expect(startHouseTag(4).participants).toHaveLength(5);
    expect(() => startHouseTag(0)).toThrow();
    expect(() => startHouseTag(5)).toThrow();
  });
  it("blocks tags through cover and enforces rest and ownership", () => {
    const state = {
      ...startHouseTag(1),
      participants: [
        { id: "human", position: { x: 10, y: 10 } },
        { id: "bot-1", position: { x: 30, y: 10 } },
      ],
    };
    const wall = [{ x: 20, y: 0, width: 0, height: 20 }];
    expect(
      houseCanSee(
        state.participants[0].position,
        state.participants[1].position,
        wall,
      ),
    ).toBe(false);
    expect(attemptHouseTag(state, "human", 0, wall)).toBe(state);
    expect(attemptHouseTag(state, "bot-1", 0, [])).toBe(state);
    const next = attemptHouseTag(state, "human", 0, []);
    expect(next.fairyId).toBe("bot-1");
    expect(attemptHouseTag(next, "bot-1", 1, [])).toBe(next);
    expect(attemptHouseTag(next, "bot-1", 2, []).fairyId).toBe("human");
  });
});
