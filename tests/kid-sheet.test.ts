import { describe, expect, it } from "vitest";
import { kidSheetFrame } from "../apps/game/src/kid-sheet";

describe("kid spritesheet animation", () => {
  it("loops idle at six frames per second and run at twelve", () => {
    expect(kidSheetFrame("idle", 0)).toBe(0);
    expect(kidSheetFrame("idle", 1 / 6)).toBe(1);
    expect(kidSheetFrame("idle", 8 / 6)).toBe(0);
    expect(kidSheetFrame("run", 0)).toBe(8);
    expect(kidSheetFrame("run", 1 / 12)).toBe(9);
    expect(kidSheetFrame("run", 8 / 12)).toBe(8);
  });

  it("plays sleep once and holds its last frame", () => {
    expect(kidSheetFrame("sleep", 0)).toBe(16);
    expect(kidSheetFrame("sleep", 1 / 8)).toBe(17);
    expect(kidSheetFrame("sleep", 2)).toBe(23);
  });
});
