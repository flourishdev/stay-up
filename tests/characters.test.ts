import { describe, expect, it } from "vitest";
import {
  characterAssignments,
  characters,
  sleepBoxes,
} from "../apps/game/src/characters";

describe("family characters", () => {
  it("assigns the selected character to the player and different characters to bots", () => {
    for (const character of characters) {
      const assigned = characterAssignments(character.id, 3);
      expect(assigned[0]).toBe(character.id);
      expect(assigned).toHaveLength(4);
      expect(new Set(assigned).size).toBe(4);
      expect(character.boxes).toHaveLength(6);
      expect(sleepBoxes[character.id]).toHaveLength(6);
    }
  });
});
