import { randomInt } from "node:crypto";
import { version } from "../../../packages/shared/room";
const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
export function allocateCode(
  used: Set<string>,
  pick = (n: number) => randomInt(n),
) {
  for (let attempt = 0; attempt < 32; attempt++) {
    const code = Array.from(
      { length: 6 },
      () => alphabet[pick(alphabet.length)],
    ).join("");
    if (!used.has(code)) {
      used.add(code);
      return code;
    }
  }
  throw new Error("Room unavailable");
}
export function compatible(options: unknown) {
  return (
    !!options &&
    typeof options === "object" &&
    Object.keys(options).length === 1 &&
    "version" in options &&
    options.version === version
  );
}
// Single loopback process: share the admission budget across sockets.
export class Admission {
  private times: number[] = [];
  constructor(private readonly origins: readonly string[]) {}
  allow(origin: string | undefined, size: number, now: number) {
    if (
      !origin ||
      !this.origins.includes(origin) ||
      !Number.isSafeInteger(size) ||
      size < 0 ||
      size > 1024
    )
      return false;
    this.times = this.times.filter((t) => now - t < 10000);
    if (this.times.length >= 40) return false;
    this.times.push(now);
    return true;
  }
}
