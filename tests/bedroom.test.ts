import { describe, expect, it } from "vitest";
import {
  childRadius,
  furniture,
  moveChild,
  room,
  spawnPoints,
} from "../apps/game/src/bedroom";

describe("bedroom movement", () => {
  it("normalizes diagonal speed", () => {
    const start = spawnPoints.a;
    const straight = moveChild(start, { x: 1, y: 0 }, 0.1);
    const diagonal = moveChild(start, { x: 1, y: -1 }, 0.1);
    expect(Math.hypot(diagonal.x - start.x, diagonal.y - start.y)).toBeCloseTo(
      straight.x - start.x,
    );
  });

  it("keeps the player inside the floor", () => {
    const start = spawnPoints.a;
    expect(moveChild(start, { x: -1, y: 0 }, 10).x).toBe(room.x + childRadius);
    expect(moveChild(start, { x: 0, y: 1 }, 10).y).toBe(
      room.y + room.height - childRadius,
    );
  });

  it("stops against both faces of the bed even in long steps", () => {
    const bed = furniture.bed;
    expect(moveChild(spawnPoints.a, { x: 0, y: -1 }, 10).y).toBe(
      bed.y + bed.height + childRadius,
    );
    expect(
      moveChild({ x: spawnPoints.a.x, y: 190 }, { x: 0, y: 1 }, 10).y,
    ).toBe(bed.y - childRadius);
  });

  it("leaves traversable aisles behind and between furniture", () => {
    expect(moveChild({ x: 90, y: 185 }, { x: 1, y: 0 }, 10).x).toBe(
      room.x + room.width - childRadius,
    );
    expect(moveChild({ x: 410, y: 165 }, { x: 0, y: 1 }, 10).y).toBe(
      room.y + room.height - childRadius,
    );
    expect(moveChild({ x: 715, y: 425 }, { x: 0, y: -1 }, 10).y).toBe(
      room.y + childRadius,
    );
  });

  it("allows moving left behind the bed above its ground footprint", () => {
    const behindBed = { x: 330, y: 234 };
    const moved = moveChild(behindBed, { x: -1, y: 0 }, 2);
    expect(moved.x).toBeLessThan(furniture.bed.x);
    expect(moved.y).toBe(behindBed.y);
    expect(moveChild({ x: 330, y: 270 }, { x: -1, y: 0 }, 1).x).toBe(
      furniture.bed.x + furniture.bed.width + childRadius,
    );
  });

  it.each(Object.values(spawnPoints))("keeps spawn %j clear", (spawn) => {
    for (const direction of [
      { x: 1, y: 0 },
      { x: -1, y: 0 },
      { x: 0, y: 1 },
      { x: 0, y: -1 },
    ]) {
      const probe = { x: spawn.x + direction.x, y: spawn.y + direction.y };
      expect(moveChild(spawn, direction, 1 / 165)).toEqual(probe);
    }
    for (const object of Object.values(furniture)) {
      const clear =
        spawn.x + childRadius <= object.x ||
        spawn.x - childRadius >= object.x + object.width ||
        spawn.y + childRadius <= object.y ||
        spawn.y - childRadius >= object.y + object.height;
      expect(clear).toBe(true);
    }
  });
});
