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
/** Reserve synchronously before any asynchronous room creation work begins. */
export function reserveRoomCode(used: Set<string>, maximum: number): string {
  if (!Number.isSafeInteger(maximum) || maximum < 1 || used.size >= maximum)
    throw new Error("Room capacity reached");
  return allocateCode(used);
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

/**
 * Isolate operation classes while keeping a 40-request total. This is not
 * client authentication or per-visitor fairness: all callers can send any path.
 */
export class InternetAdmission {
  private times: { time: number; route: InternetAdmissionRoute }[] = [];
  constructor(private readonly origins: readonly string[]) {}

  allow(
    origin: string | undefined,
    size: number,
    now: number,
    route: InternetAdmissionRoute,
  ): boolean {
    if (
      !origin ||
      !this.origins.includes(origin) ||
      !Number.isSafeInteger(size) ||
      size < 0 ||
      size > 1024
    )
      return false;
    this.times = this.times.filter((entry) => now - entry.time < 10000);
    const reconnect = route === "reconnect";
    const sameClass = this.times.filter(
      (entry) => entry.route === route,
    ).length;
    const general = this.times.filter(
      (entry) => entry.route !== "reconnect",
    ).length;
    const limits = { create: 8, join: 20, preflight: 20, reconnect: 16 };
    if (
      this.times.length >= 40 ||
      sameClass >= limits[route] ||
      (!reconnect && general >= 24)
    )
      return false;
    this.times.push({ time: now, route });
    return true;
  }
}

export type InternetAdmissionRoute =
  "create" | "join" | "preflight" | "reconnect";
