export const version = "korben-v3:1";
export type Point = { x: number; y: number };
export type Command = { seq: number } & (
  | { type: "move"; x: number; y: number }
  | { type: "door" }
  | { type: "bots"; count: number }
);
export interface View {
  tick: number;
  ack: number;
  self: string;
  host: boolean;
  bots?: number;
  players: {
    id: string;
    position: Point;
    appearance: string;
    facing: number;
    moving: boolean;
  }[];
  doors: { id: string; start: Point; end: Point; fraction: number }[];
  viewport: Point & { width: number; height: number };
  polygon: readonly Point[];
}
export function validCommand(value: unknown): value is Command {
  if (
    !value ||
    typeof value !== "object" ||
    Array.isArray(value) ||
    !("seq" in value) ||
    typeof value.seq !== "number" ||
    !Number.isSafeInteger(value.seq) ||
    value.seq < 1 ||
    !("type" in value)
  )
    return false;
  const n = Object.keys(value).length;
  switch (value.type) {
    case "door":
      return n === 2;
    case "bots":
      return (
        n === 3 &&
        "count" in value &&
        typeof value.count === "number" &&
        Number.isInteger(value.count) &&
        value.count >= 0 &&
        value.count <= 7
      );
    case "move":
      return (
        n === 4 &&
        "x" in value &&
        "y" in value &&
        [value.x, value.y].every((v) => v === 0 || v === 1 || v === -1)
      );
    default:
      return false;
  }
}
export class FixedClock {
  private remainder = 0;
  advance(ms: number, step: () => void) {
    if (!Number.isFinite(ms) || ms < 0)
      throw new RangeError("Invalid elapsed time");
    this.remainder += Math.min(ms, 200) * 30;
    while (this.remainder >= 1000) {
      this.remainder -= 1000;
      step();
    }
  }
}
