import { describe, expect, it } from "vitest";
import {
  lieDownDuration,
  lieDownFrame,
} from "../apps/game/src/lie-down-animation";

describe("lie-down animation", () => {
  it("advances through six poses and holds the sleeping pose", () => {
    expect(
      [0, 1, 2, 3, 4, 5].map((frame) =>
        lieDownFrame(((frame + 0.5) * lieDownDuration) / 6),
      ),
    ).toEqual([0, 1, 2, 3, 4, 5]);
    expect(lieDownFrame(-1)).toBe(0);
    expect(lieDownFrame(1.5)).toBe(5);
  });
});
