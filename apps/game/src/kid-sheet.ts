/** Frame timing supplied with the 8-by-3, 128px-per-frame artwork. */
export function kidSheetFrame(
  state: "idle" | "run" | "sleep",
  seconds: number,
): number {
  const time = Math.max(0, seconds);
  if (state === "sleep") return 16 + Math.min(7, Math.floor(time * 8));
  return (
    (state === "run" ? 8 : 0) +
    (Math.floor(time * (state === "run" ? 12 : 6)) % 8)
  );
}
