/** Server-side idle deadline for internet rooms; durations are milliseconds. */
export class RoomIdleTimeout {
  private readonly idleMs: number;
  private readonly warningMs: number;
  private readonly now: () => number;
  private lastActivity: number;
  private expired = false;

  constructor(
    options: { idleMs?: number; warningMs?: number; now?: () => number } = {},
  ) {
    this.idleMs = options.idleMs ?? 15 * 60_000;
    this.warningMs = options.warningMs ?? 60_000;
    this.now = options.now ?? Date.now;
    if (
      !Number.isFinite(this.idleMs) ||
      !Number.isFinite(this.warningMs) ||
      this.idleMs <= 0 ||
      this.warningMs <= 0 ||
      this.warningMs > this.idleMs
    ) {
      throw new Error("Invalid room idle timeout configuration");
    }
    this.lastActivity = this.now();
  }

  status(): { kind: "active" | "warning" | "expired"; remainingMs: number } {
    const remainingMs = Math.max(
      0,
      this.lastActivity + this.idleMs - this.now(),
    );
    if (remainingMs === 0) this.expired = true;
    if (this.expired) return { kind: "expired", remainingMs: 0 };
    return {
      kind: remainingMs <= this.warningMs ? "warning" : "active",
      remainingMs,
    };
  }

  /** Only call for a command received from a human after server validation. */
  recordHumanInput(command: unknown, accepted: boolean): boolean {
    if (
      !accepted ||
      this.status().kind === "expired" ||
      !isGameplayInput(command)
    )
      return false;
    this.lastActivity = this.now();
    return true;
  }
}

function isGameplayInput(command: unknown): boolean {
  if (typeof command !== "object" || command === null) return false;
  const input = command as Record<string, unknown>;
  if (input.type === "door" || input.type === "tag") return true;
  return (
    input.type === "move" &&
    typeof input.x === "number" &&
    typeof input.y === "number" &&
    (input.x !== 0 || input.y !== 0)
  );
}
