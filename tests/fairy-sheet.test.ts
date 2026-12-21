import { describe, expect, it } from "vitest";
import { fairySheetFrame } from "../apps/game/src/fairy-sheet";

describe("fairy spritesheet", () => {
  it("loops idle and fly rows at their supplied rates", () => {
    expect(fairySheetFrame("idle", 1 / 6)).toBe(1);
    expect(fairySheetFrame("idle", 8 / 6)).toBe(0);
    expect(fairySheetFrame("fly", 1 / 12)).toBe(9);
    expect(fairySheetFrame("fly", 8 / 12)).toBe(8);
  });
  it("shows all eight cast frames before the caller returns to idle or flight", () => {
    expect(fairySheetFrame("cast", 0)).toBe(16);
    expect(fairySheetFrame("cast", 7 / 8)).toBe(23);
  });
});
