import {
  closedHouseDoorSegments,
  type HouseDoor,
  type HouseDoorStates,
} from "./house-doors";
import {
  houseFloorBoundary,
  houseSightBlockers,
  type HouseGeometry,
} from "./house-geometry";
import { hasLineOfSight } from "./line-of-sight";
import type { Point, Rectangle } from "./map-geometry";

export function houseStaticSightBlockers(house: HouseGeometry): Rectangle[] {
  return [...houseFloorBoundary(house), ...houseSightBlockers(house)];
}

export function houseActiveSightBlockers(
  staticBlockers: readonly Rectangle[],
  doors: readonly HouseDoor[],
  states: HouseDoorStates,
  now: number,
): Rectangle[] {
  return [...staticBlockers, ...closedHouseDoorSegments(doors, states, now)];
}

/** Shared by rendering, bots and tag eligibility, independently of the fog mask. */
export function houseCanSee(
  from: Point,
  to: Point,
  blockers: readonly Rectangle[],
): boolean {
  return hasLineOfSight(from, to, blockers);
}

/** Clip to the viewport so walls crossing its edge contribute ray endpoints. */
export function clipHouseSightBlockers(
  blockers: readonly Rectangle[],
  viewport: Rectangle,
): Rectangle[] {
  return blockers.flatMap((box) => {
    const x = Math.max(box.x, viewport.x);
    const y = Math.max(box.y, viewport.y);
    const right = Math.min(box.x + box.width, viewport.x + viewport.width);
    const bottom = Math.min(box.y + box.height, viewport.y + viewport.height);
    return right < x || bottom < y
      ? []
      : [{ x, y, width: right - x, height: bottom - y }];
  });
}
