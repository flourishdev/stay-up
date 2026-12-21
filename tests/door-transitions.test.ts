import { describe, expect, it } from "vitest";
import {
  advanceDoor,
  doorAllowsPassage,
  doorOpenFraction,
  requestDoor,
} from "../apps/game/src/door-transitions";

describe("door transition rules", () => {
  it.each([
    ["open", "closed", "closing"],
    ["closed", "open", "opening"],
  ] as const)(
    "transitions from %s to %s without reversing",
    (initial, target, moving) => {
      const started = requestDoor({ kind: initial }, target, 10);
      expect(started).toEqual({ kind: moving, startedAt: 10 });
      expect(requestDoor(started, initial, 10.5)).toBe(started);
      expect(requestDoor(started, target, 10.9)).toBe(started);
      expect(advanceDoor(started, 10.999)).toBe(started);
      expect(advanceDoor(started, 11)).toEqual({ kind: target });
      expect(requestDoor(started, initial, 11)).toEqual({
        kind: initial === "open" ? "opening" : "closing",
        startedAt: 11,
      });
    },
  );

  it("leaves a request for the current state unchanged", () => {
    const state = { kind: "open" } as const;
    expect(requestDoor(state, "open", 0)).toBe(state);
  });

  it("allows passage as soon as opening starts and until closing completes", () => {
    expect(doorAllowsPassage({ kind: "closed" }, 0)).toBe(false);
    expect(doorAllowsPassage({ kind: "opening", startedAt: 0 }, 0)).toBe(true);
    expect(doorAllowsPassage({ kind: "opening", startedAt: 0 }, 1)).toBe(true);
    expect(doorAllowsPassage({ kind: "closing", startedAt: 0 }, 0.999)).toBe(
      true,
    );
    expect(doorAllowsPassage({ kind: "closing", startedAt: 0 }, 1)).toBe(false);
  });

  it("animates openness in both directions without changing passage timing", () => {
    expect(doorOpenFraction({ kind: "closed" }, 0)).toBe(0);
    expect(doorOpenFraction({ kind: "open" }, 0)).toBe(1);
    expect(doorOpenFraction({ kind: "opening", startedAt: 10 }, 10.25)).toBe(
      0.25,
    );
    expect(doorOpenFraction({ kind: "closing", startedAt: 10 }, 10.25)).toBe(
      0.75,
    );
    expect(doorOpenFraction({ kind: "opening", startedAt: 10 }, 11)).toBe(1);
    expect(doorOpenFraction({ kind: "closing", startedAt: 10 }, 11)).toBe(0);
  });

  it("rejects invalid or backwards time", () => {
    expect(() => advanceDoor({ kind: "open" }, NaN)).toThrow(RangeError);
    expect(() => advanceDoor({ kind: "opening", startedAt: 2 }, 1)).toThrow(
      RangeError,
    );
  });
});
