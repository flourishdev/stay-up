import { describe, expect, it } from "vitest";
import {
  fairyWingFrame,
  kidWalkFrame,
  lavenderWalkFrame,
  lavenderWalkPose,
} from "../apps/game/src/experimental-animation";

describe("experimental animation cycles", () => {
  it("uses a standing transition between each child's walk poses", () => {
    expect([0, 1, 2, 3, 4].map((n) => kidWalkFrame((n + 0.01) / 8))).toEqual([
      1, 0, 2, 0, 1,
    ]);
  });
  it("cycles through the lavender walk frames", () => {
    expect(
      Array.from({ length: 7 }, (_, i) => lavenderWalkFrame((i + 0.01) / 7)),
    ).toEqual([0, 1, 2, 3, 4, 5, 0]);
  });
  it("places the new passing pose between the two stride poses", () => {
    expect(
      [0, 1, 2, 3, 4].map((n) => lavenderWalkPose((n + 0.01) / 8)),
    ).toEqual([0, "passing", 2, "passing", 0]);
  });
  it("cycles through the fairy wing poses", () => {
    expect(
      Array.from({ length: 5 }, (_, i) => fairyWingFrame((i + 0.01) / 6)),
    ).toEqual([0, 1, 2, 3, 0]);
  });
});
