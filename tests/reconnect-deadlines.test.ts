import { describe, expect, it } from "vitest";
import { ReconnectDeadlines } from "../apps/server/src/reconnect-deadlines";

describe("absolute reconnect reservations", () => {
  it("expires at 60 seconds even without intervening timer callbacks", () => {
    let now = 1000;
    const deadlines = new ReconnectDeadlines(() => now);
    deadlines.reserve("one");
    now = 60999;
    expect(deadlines.expire()).toEqual([]);
    now = 61000;
    expect(deadlines.expire()).toEqual(["one"]);
    expect(deadlines.expire()).toEqual([]);
  });
  it("does not expire a reclaimed seat and permits a later reservation", () => {
    let now = 0;
    const deadlines = new ReconnectDeadlines(() => now);
    deadlines.reserve("one");
    deadlines.remove("one");
    now = 61000;
    expect(deadlines.expire()).toEqual([]);
    deadlines.reserve("one");
    now = 121000;
    expect(deadlines.expire()).toEqual(["one"]);
  });
});
