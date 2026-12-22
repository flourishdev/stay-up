/** Exponential retry delay with bounded jitter; the caller enforces the deadline. */
export function reconnectDelay(
  attempt: number,
  random: () => number = Math.random,
): number {
  const base = Math.min(1000 * 2 ** Math.min(attempt, 3), 8000);
  return Math.round(base * (0.75 + random() * 0.5));
}
