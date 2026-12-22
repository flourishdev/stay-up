import type { Point } from "./room";

export const houseMovementSpeed = (165 * 100) / 84;

export function displacement(x: number, y: number, seconds: number): Point {
  const scale = (houseMovementSpeed * seconds) / Math.max(1, Math.hypot(x, y));
  return { x: x * scale, y: y * scale };
}
