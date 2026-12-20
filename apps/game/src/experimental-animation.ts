export function lavenderWalkFrame(time: number): number {
  return Math.floor(time * 7) % 6;
}

/** Interleave a single passing pose between the two selected stride poses. */
export function lavenderWalkPose(time: number): number | "passing" {
  const poses = [0, "passing", 2, "passing"] as const;
  return poses[Math.floor(time * 8) % poses.length];
}

/** Use the standing pose as a brief transition between the existing walk poses. */
export function kidWalkFrame(time: number): number {
  const frames = [1, 0, 2, 0] as const;
  return frames[Math.floor(time * 8) % frames.length];
}

export function fairyWingFrame(time: number): number {
  return Math.floor(time * 6) % 4;
}
