import { describe, expect, it } from "vitest";
import { houseGeometry } from "../apps/game/src/house-geometry";
import {
  houseDoors,
  initialHouseDoorStates,
} from "../apps/game/src/house-doors";
import {
  houseMovementSolids,
  moveInHouse,
} from "../apps/game/src/house-movement";
import layout from "../apps/game/src/house-data/layout.json";
import { houseSpawnPoints } from "../apps/game/src/house-tag";
import type { Point } from "../apps/game/src/map-geometry";

describe("house route clearance", () => {
  it("reaches every supplied standing point and doorway with the actual movement rules", () => {
    const step = 24;
    const columns = Math.floor(houseGeometry.width / step);
    const rows = Math.floor(houseGeometry.height / step);
    const solids = houseMovementSolids(houseGeometry);
    const states = initialHouseDoorStates(houseDoors);
    const point = (index: number): Point => ({
      x: (index % columns) * step + step / 2,
      y: Math.floor(index / columns) * step + step / 2,
    });
    const move = (from: Point, to: Point): boolean => {
      try {
        const result = moveInHouse(
          houseGeometry,
          solids,
          houseDoors,
          states,
          from,
          { x: to.x - from.x, y: to.y - from.y },
          24,
          0,
        );
        return result.x === to.x && result.y === to.y;
      } catch (error) {
        if (error instanceof RangeError) return false;
        throw error;
      }
    };
    const start = Math.floor(2300 / step) * columns + Math.floor(1270 / step);
    const visited = new Uint8Array(columns * rows);
    const queue = [start];
    visited[start] = 1;
    for (let at = 0; at < queue.length; at++) {
      const index = queue[at],
        x = index % columns,
        y = Math.floor(index / columns);
      for (const [dx, dy] of [
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1],
      ]) {
        if (x + dx < 0 || x + dx >= columns || y + dy < 0 || y + dy >= rows)
          continue;
        const next = index + dx + dy * columns;
        if (!visited[next] && move(point(index), point(next))) {
          visited[next] = 1;
          queue.push(next);
        }
      }
    }
    const reachable = (target: Point) => {
      const cx = Math.floor(target.x / step),
        cy = Math.floor(target.y / step);
      for (let y = cy - 2; y <= cy + 2; y++)
        for (let x = cx - 2; x <= cx + 2; x++) {
          if (x < 0 || x >= columns || y < 0 || y >= rows) continue;
          const index = y * columns + x;
          if (visited[index] && move(point(index), target)) return true;
        }
      return false;
    };
    const targets = [
      ...houseSpawnPoints.map((p, index) => ({
        id: `spawn-${index}`,
        point: p,
      })),
      ...houseGeometry.standingPoints.map((p) => ({ id: p.id, point: p })),
      ...layout.openings.map((opening, index) => ({
        id: `opening-${index}-${opening.to}`,
        point: {
          x: opening.x + (opening.width ?? 0) / 2,
          y: opening.y + (opening.height ?? 0) / 2,
        },
      })),
    ];
    const unreachable = targets
      .filter((target) => !reachable(target.point))
      .map((target) => target.id);
    expect(unreachable).toEqual([]);
    for (const x of [980, 1676]) {
      expect(move({ x, y: 3700 }, { x, y: 4000 })).toBe(true);
      expect(move({ x, y: 4000 }, { x, y: 3700 })).toBe(true);
    }
  }, 30000);
});
