/** Select a walk frame only while the child actually changes position. */
export function optionBWalkFrame(
  moving: boolean,
  walkTime: number,
): number | null {
  return moving ? Math.floor(walkTime * 8) % 4 : null;
}
