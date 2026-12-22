import floorData from "./house-data/floors.json";
import layoutData from "./house-data/layout.json";
import standingData from "./house-data/standing-points.json";
import type { Point, Rectangle } from "./map-geometry";

export interface HouseFootprint {
  id: string;
  bounds: Rectangle;
  blocksMovement: boolean;
  blocksSight: boolean;
}

export interface HouseGeometry {
  width: number;
  height: number;
  floors: readonly Rectangle[];
  furniture: readonly HouseFootprint[];
  standingPoints: readonly (Point & { id: string })[];
}

export function readHouseFurniture(
  objects: readonly {
    id: string;
    footprint?: Rectangle;
    blocksMovement?: boolean;
    blocksSight?: boolean;
  }[],
): HouseFootprint[] {
  return objects.flatMap((object) => {
    if (
      typeof object.blocksMovement !== "boolean" ||
      typeof object.blocksSight !== "boolean"
    )
      throw new Error("Missing house furniture flags");
    if (!object.blocksMovement && !object.blocksSight) return [];
    if (!object.footprint) throw new Error("Missing house furniture footprint");
    return [
      {
        id: object.id,
        bounds: object.footprint,
        blocksMovement: object.blocksMovement,
        blocksSight: object.blocksSight,
      },
    ];
  });
}

/** Coordinates are the source image's top-left world pixels. */
export const houseGeometry: HouseGeometry = {
  width: layoutData.width,
  height: layoutData.height,
  floors: floorData.map(([x, y, width, height]) => ({ x, y, width, height })),
  furniture: readHouseFurniture(layoutData.objects),
  standingPoints: standingData,
};

function validBox(box: Rectangle, width: number, height: number): boolean {
  return (
    [box.x, box.y, box.width, box.height].every(Number.isFinite) &&
    box.x >= 0 &&
    box.y >= 0 &&
    box.width > 0 &&
    box.height > 0 &&
    box.x + box.width <= width &&
    box.y + box.height <= height
  );
}

/** Validate data shape and point centers; clearance and reachability are separate checks. */
export function validateHouseGeometry(house: HouseGeometry): void {
  if (
    !Number.isFinite(house.width) ||
    !Number.isFinite(house.height) ||
    house.width <= 0 ||
    house.height <= 0 ||
    house.floors.length === 0
  )
    throw new Error("Invalid house bounds");
  if (!house.floors.every((box) => validBox(box, house.width, house.height)))
    throw new Error("Invalid house floor");
  const ids = new Set<string>();
  for (const item of house.furniture) {
    if (
      !item.id ||
      ids.has(item.id) ||
      !validBox(item.bounds, house.width, house.height) ||
      typeof item.blocksMovement !== "boolean" ||
      typeof item.blocksSight !== "boolean"
    )
      throw new Error("Invalid house furniture");
    ids.add(item.id);
  }
  const points = new Set<string>();
  for (const point of house.standingPoints) {
    if (
      !ids.has(point.id) ||
      points.has(point.id) ||
      !Number.isFinite(point.x) ||
      !Number.isFinite(point.y) ||
      !house.floors.some((floor) => contains(floor, point)) ||
      house.furniture.some(
        (item) => item.blocksMovement && contains(item.bounds, point),
      )
    )
      throw new Error("Invalid house standing point");
    points.add(point.id);
  }
}

function contains(box: Rectangle, point: Point): boolean {
  return (
    point.x >= box.x &&
    point.x <= box.x + box.width &&
    point.y >= box.y &&
    point.y <= box.y + box.height
  );
}

/** Floor rectangles overlap deliberately; movement uses their union. */
export function isOnHouseFloor(house: HouseGeometry, point: Point): boolean {
  return (
    Number.isFinite(point.x) &&
    Number.isFinite(point.y) &&
    house.floors.some((floor) => contains(floor, point))
  );
}

export function houseMovementObstacles(house: HouseGeometry): Rectangle[] {
  return house.furniture
    .filter((item) => item.blocksMovement)
    .map((item) => ({ ...item.bounds }));
}

export function houseSightBlockers(house: HouseGeometry): Rectangle[] {
  return house.furniture
    .filter((item) => item.blocksSight)
    .map((item) => ({ ...item.bounds }));
}

/**
 * Derive the outside edge of the floor union. Overlapping rectangles are
 * deliberately not treated as individual rooms with walls between them.
 */
export function houseFloorBoundary(house: HouseGeometry): Rectangle[] {
  const xs = [
    ...new Set(house.floors.flatMap((f) => [f.x, f.x + f.width])),
  ].sort((a, b) => a - b);
  const ys = [
    ...new Set(house.floors.flatMap((f) => [f.y, f.y + f.height])),
  ].sort((a, b) => a - b);
  const occupied = (x: number, y: number) =>
    house.floors.some(
      (floor) =>
        x > floor.x &&
        x < floor.x + floor.width &&
        y > floor.y &&
        y < floor.y + floor.height,
    );
  const result: Rectangle[] = [];
  for (let yi = 0; yi < ys.length - 1; yi++) {
    const y = (ys[yi] + ys[yi + 1]) / 2;
    for (let xi = 0; xi < xs.length; xi++) {
      const left = xi > 0 && occupied((xs[xi - 1] + xs[xi]) / 2, y);
      const right =
        xi < xs.length - 1 && occupied((xs[xi] + xs[xi + 1]) / 2, y);
      if (left !== right)
        result.push({
          x: xs[xi],
          y: ys[yi],
          width: 0,
          height: ys[yi + 1] - ys[yi],
        });
    }
  }
  for (let xi = 0; xi < xs.length - 1; xi++) {
    const x = (xs[xi] + xs[xi + 1]) / 2;
    for (let yi = 0; yi < ys.length; yi++) {
      const above = yi > 0 && occupied(x, (ys[yi - 1] + ys[yi]) / 2);
      const below =
        yi < ys.length - 1 && occupied(x, (ys[yi] + ys[yi + 1]) / 2);
      if (above !== below)
        result.push({
          x: xs[xi],
          y: ys[yi],
          width: xs[xi + 1] - xs[xi],
          height: 0,
        });
    }
  }
  return result;
}
