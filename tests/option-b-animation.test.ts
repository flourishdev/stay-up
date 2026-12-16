import { describe, expect, it } from "vitest";
import { optionBWalkFrame } from "../apps/game/src/option-b-animation";

describe("Option B walk preview", () => {
  it("cycles through the four poses while moving", () => {
    expect(
      [0, 0.125, 0.25, 0.375, 0.5].map((time) => optionBWalkFrame(true, time)),
    ).toEqual([0, 1, 2, 3, 0]);
  });

  it("returns to idle when stopped or blocked", () => {
    expect(optionBWalkFrame(false, 0.25)).toBeNull();
  });
});
