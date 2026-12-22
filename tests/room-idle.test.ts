import { describe, expect, it } from "vitest";
import { RoomIdleTimeout } from "../apps/server/src/idle-room";

describe("internet room inactivity", () => {
  it("warns after 14 minutes, resets on gameplay, then expires at 15 minutes", () => {
    let now = 0;
    const idle = new RoomIdleTimeout({ now: () => now });
    now = 14 * 60_000 - 1;
    expect(idle.status().kind).toBe("active");
    now++;
    expect(idle.status()).toEqual({ kind: "warning", remainingMs: 60_000 });
    expect(idle.recordHumanInput({ type: "door" }, true)).toBe(true);
    expect(idle.status().kind).toBe("active");
    now += 15 * 60_000;
    expect(idle.status()).toEqual({ kind: "expired", remainingMs: 0 });
    expect(idle.recordHumanInput({ type: "tag" }, true)).toBe(false);
  });

  it("ignores denied, zero-movement and non-gameplay messages", () => {
    let now = 0;
    const idle = new RoomIdleTimeout({
      idleMs: 10_000,
      warningMs: 1_000,
      now: () => now,
    });
    now = 9_000;
    for (const command of [
      null,
      {},
      { type: "heartbeat" },
      { type: "bots", count: 4 },
      { type: "move", x: 0, y: 0 },
    ]) {
      expect(idle.recordHumanInput(command, true)).toBe(false);
    }
    expect(idle.recordHumanInput({ type: "move", x: 1, y: 0 }, false)).toBe(
      false,
    );
    expect(idle.status().kind).toBe("warning");
    expect(idle.recordHumanInput({ type: "move", x: 1, y: 0 }, true)).toBe(
      true,
    );
    expect(idle.status().kind).toBe("active");
  });

  it("expires based on absolute elapsed time even when no checks ran during suspension", () => {
    let now = 1_000;
    const idle = new RoomIdleTimeout({
      idleMs: 10_000,
      warningMs: 1_000,
      now: () => now,
    });
    now += 11_000;
    expect(idle.recordHumanInput({ type: "tag" }, true)).toBe(false);
    expect(idle.status().kind).toBe("expired");
    now = 0;
    expect(idle.status().kind).toBe("expired");
  });

  it("rejects invalid duration configurations", () => {
    expect(() => new RoomIdleTimeout({ idleMs: 0 })).toThrow();
    expect(
      () => new RoomIdleTimeout({ idleMs: 100, warningMs: 101 }),
    ).toThrow();
    expect(() => new RoomIdleTimeout({ idleMs: Infinity })).toThrow();
  });
});
