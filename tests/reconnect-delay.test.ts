import { describe, expect, it } from "vitest";
import { reconnectDelay } from "../apps/game/src/reconnect-delay";

describe("reconnect retry delay", () => {
  it("backs off with jitter and a bounded maximum", () => {
    expect(reconnectDelay(0, () => 0)).toBe(750);
    expect(reconnectDelay(1, () => 0.5)).toBe(2000);
    expect(reconnectDelay(20, () => 1)).toBe(10000);
  });
});
