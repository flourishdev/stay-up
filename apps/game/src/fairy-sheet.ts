/** The cast row plays once and returns to the appropriate looping state. */
export function fairySheetFrame(
  state: "idle" | "fly" | "cast",
  seconds: number,
): number {
  const time = Math.max(0, seconds);
  if (state === "cast") return 16 + Math.min(7, Math.floor(time * 8));
  return (
    (state === "fly" ? 8 : 0) +
    (Math.floor(time * (state === "fly" ? 12 : 6)) % 8)
  );
}
