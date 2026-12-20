import { describe, expect, it } from "vitest";
import { hasLineOfSight } from "../apps/game/src/line-of-sight";
import type { MapGeometry } from "../apps/game/src/map-geometry";

describe("line of sight", () => {
  const wall = { x: 5, y: -2, width: 1, height: 4 };
  it("handles diagonal paths and ignores blockers beyond the segment", () => {
    expect(hasLineOfSight({ x: 0, y: -5 }, { x: 10, y: 5 }, [wall])).toBe(
      false,
    );
    expect(hasLineOfSight({ x: 0, y: 4 }, { x: 10, y: 8 }, [wall])).toBe(true);
    expect(hasLineOfSight({ x: 7, y: 0 }, { x: 10, y: 0 }, [wall])).toBe(true);
    expect(hasLineOfSight({ x: 0, y: 0 }, { x: 4, y: 0 }, [wall])).toBe(true);
  });
  it("allows clear paths and blocks paths through a wall in either direction", () => {
    expect(hasLineOfSight({ x: 0, y: 0 }, { x: 10, y: 0 }, [])).toBe(true);
    expect(hasLineOfSight({ x: 0, y: 0 }, { x: 10, y: 0 }, [wall])).toBe(false);
    expect(hasLineOfSight({ x: 10, y: 0 }, { x: 0, y: 0 }, [wall])).toBe(false);
    expect(hasLineOfSight({ x: 0, y: 3 }, { x: 10, y: 3 }, [wall])).toBe(true);
    expect(hasLineOfSight({ x: 0, y: 0 }, { x: 4, y: 0 }, [wall])).toBe(true);
  });
  it("sees through a doorway gap but not through adjoining wall sections", () => {
    const walls = [
      { x: 5, y: -10, width: 1, height: 8 },
      { x: 5, y: 2, width: 1, height: 8 },
    ];
    expect(hasLineOfSight({ x: 0, y: 0 }, { x: 10, y: 0 }, walls)).toBe(true);
    expect(hasLineOfSight({ x: 0, y: 3 }, { x: 10, y: 3 }, walls)).toBe(false);
  });
  it("blocks tangencies, endpoints inside or on walls, and zero-length paths in walls", () => {
    expect(hasLineOfSight({ x: 0, y: 2 }, { x: 10, y: 2 }, [wall])).toBe(false);
    expect(hasLineOfSight({ x: 0, y: -7 }, { x: 5, y: -2 }, [wall])).toBe(
      false,
    );
    expect(hasLineOfSight({ x: 5, y: 0 }, { x: 0, y: 0 }, [wall])).toBe(false);
    expect(hasLineOfSight({ x: 5.5, y: 0 }, { x: 5.5, y: 0 }, [wall])).toBe(
      false,
    );
    expect(hasLineOfSight({ x: 0, y: 0 }, { x: 0, y: 0 }, [wall])).toBe(true);
  });
  it("keeps movement obstacles independent from sight blockers", () => {
    const geometry: MapGeometry = {
      movementObstacles: [wall],
      sightBlockers: [],
    };
    expect(
      hasLineOfSight({ x: 0, y: 0 }, { x: 10, y: 0 }, geometry.sightBlockers),
    ).toBe(true);
  });
});
