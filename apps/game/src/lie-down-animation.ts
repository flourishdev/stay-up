export const lieDownDuration = 0.4;
export const lieDownFrameCount = 6;

export function lieDownFrame(elapsed: number): number {
  return Math.min(
    lieDownFrameCount - 1,
    Math.max(0, Math.floor((elapsed / lieDownDuration) * lieDownFrameCount)),
  );
}
