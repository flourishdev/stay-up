import { houseCanSee } from "./house-visibility";
import type { Point, Rectangle } from "./map-geometry";

/**
 * Use only a currently visible threat. Pick a reachable first step that
 * increases separation; if trapped, stay put instead of approaching it.
 */
export function houseFleeWaypoint(
  child: Point,
  fairy: Point,
  blockers: readonly Rectangle[],
  routeTo: (target: Point) => Point | null,
): Point | null {
  if (!houseCanSee(child, fairy, blockers)) return null;
  const currentDistance = Math.hypot(child.x - fairy.x, child.y - fairy.y);
  const angle = Math.atan2(child.y - fairy.y, child.x - fairy.x);
  for (const turn of [
    0,
    Math.PI / 4,
    -Math.PI / 4,
    Math.PI / 2,
    -Math.PI / 2,
  ]) {
    for (const distance of [192, 96, 48]) {
      const target = {
        x: child.x + Math.cos(angle + turn) * distance,
        y: child.y + Math.sin(angle + turn) * distance,
      };
      const waypoint = routeTo(target);
      if (
        waypoint &&
        (child.x - fairy.x) * (waypoint.x - child.x) +
          (child.y - fairy.y) * (waypoint.y - child.y) >=
          0 &&
        Math.hypot(waypoint.x - fairy.x, waypoint.y - fairy.y) >
          currentDistance + 0.1
      )
        return waypoint;
    }
  }
  return null;
}
