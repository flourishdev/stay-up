import { describe, expect, it, vi } from "vitest";
import { World } from "../apps/server/src/world";
import { validCommand, version } from "../packages/shared/room";
import * as navigation from "../apps/game/src/house-navigation";

function game() {
  const w = new World();
  w.join("a");
  w.join("b");
  w.join("c");
  w.seats.get("a")!.position = { x: 1500, y: 2300 };
  w.seats.get("b")!.position = { x: 1555, y: 2300 };
  w.seats.get("c")!.position = { x: 1600, y: 2300 };
  expect(w.command("a", { type: "mode", mode: "tag", seq: 1 })).toBe(true);
  return w;
}

describe("multiplayer fairy tag", () => {
  it("validates the protocol and restricts mode selection to host", () => {
    const w = new World();
    w.join("a");
    w.join("b");
    expect(version).toBe("korben-v3:4");
    expect(w.command("b", { type: "mode", mode: "tag", seq: 1 })).toBe(false);
    expect(w.mode).toBe("free");
    for (const c of [
      { type: "tag", seq: 2, target: "a" },
      { type: "mode", mode: "secret", seq: 2 },
      { type: "mode", mode: "tag", seq: 2, actor: "a" },
    ])
      expect(validCommand(c)).toBe(false);
    expect(w.command("a", { type: "tag", seq: 1 })).toBe(false);
  });

  it("uses exact range, transfers once, and enforces two-second rest", () => {
    const w = game(),
      b = w.seats.get("b")!;
    expect(w.command("b", { type: "tag", seq: 1 })).toBe(false);
    expect(w.command("a", { type: "tag", seq: 2 })).toBe(true);
    expect(w.fairy).toBe("b");
    expect(w.restUntil).toBe(60);
    expect(w.command("b", { type: "move", x: 1, y: 0, seq: 2 })).toBe(false);
    expect(w.command("b", { type: "tag", seq: 3 })).toBe(false);
    const position = { ...b.position };
    for (let i = 0; i < 59; i++) w.step();
    expect(b.position).toEqual(position);
    expect(w.command("b", { type: "tag", seq: 4 })).toBe(false);
    w.step();
    expect(w.command("b", { type: "tag", seq: 5 })).toBe(true);
    expect(w.fairy).not.toBe("b");
  });

  it("blocks tags at closed doors, allows opening doors, and rejects out of range", () => {
    const w = game(),
      a = w.seats.get("a")!,
      b = w.seats.get("b")!,
      c = w.seats.get("c")!;
    a.position = { x: 2440, y: 1800 };
    b.position = { x: 2488, y: 1800 };
    c.position = { x: 1500, y: 2300 };
    w.states = { ...w.states, space: { kind: "closed" } };
    w.command("a", { type: "tag", seq: 2 });
    expect(w.fairy).toBe("a");
    w.states = { ...w.states, space: { kind: "open" } };
    b.position = { x: 2496, y: 1800 };
    w.command("a", { type: "tag", seq: 3 });
    expect(w.fairy).toBe("a");
    b.position = { x: 2495, y: 1800 };
    w.command("a", { type: "tag", seq: 4 });
    expect(w.fairy).toBe("b");
  });

  it("retains a disconnected fairy, then reassigns only to an online seat on removal", () => {
    const w = game();
    w.drop("a");
    for (let i = 0; i < 120; i++) w.step();
    expect(w.fairy).toBe("a");
    expect(w.command("a", { type: "tag", seq: 2 })).toBe(false);
    expect(w.resume("a")).toBe(true);
    expect(w.fairy).toBe("a");
    w.drop("a");
    w.drop("b");
    w.remove("a");
    expect(w.fairy).toBe("c");
    expect(w.restUntil).toBe(w.tick + 60);
  });

  it("does not replay a cast after losing sight or reconnecting", () => {
    const w = game();
    w.command("a", { type: "tag", seq: 2 });
    expect(w.view("c").effects).toHaveLength(1);
    const c = w.seats.get("c")!;
    c.position = { x: 2425, y: 1800 };
    expect(w.view("c").effects).toHaveLength(0);
    c.position = { x: 1600, y: 2300 };
    expect(w.view("c").effects).toHaveLength(0);
    expect(w.view("a").effects).toHaveLength(1);
    w.drop("a");
    w.resume("a");
    expect(w.view("a").effects).toHaveLength(0);
  });

  it("does not replay a cast if sight was lost and regained between network views", () => {
    const w = game();
    w.command("a", { type: "tag", seq: 2 });
    expect(w.view("c").effects).toHaveLength(1);
    w.seats.get("c")!.position = { x: 2425, y: 1800 };
    w.step();
    w.seats.get("c")!.position = { x: 1600, y: 2300 };
    w.step();
    expect(w.view("c").effects).toHaveLength(0);
  });

  it.each(["a", "b"])(
    "never replays a cast after endpoint %s drops and resumes between steps",
    (endpoint) => {
      const w = game();
      w.command("a", { type: "tag", seq: 2 });
      expect(w.view("c").effects).toHaveLength(1);
      w.drop(endpoint);
      expect(w.resume(endpoint)).toBe(true);
      expect(w.view("c").effects).toHaveLength(0);
    },
  );

  it("reassigns the fairy when the host removes a fairy bot", () => {
    const w = game();
    expect(w.command("a", { type: "bots", count: 1, seq: 2 })).toBe(true);
    const bot = w.bots[0];
    bot.position = { x: 1530, y: 2300 };
    w.seats.get("b")!.position = { x: 1800, y: 2300 };
    w.seats.get("c")!.position = { x: 1900, y: 2300 };
    w.command("a", { type: "tag", seq: 3 });
    expect(w.seats.get(w.fairy!)?.id).toBe(bot.id);
    w.command("a", { type: "bots", count: 0, seq: 4 });
    expect(w.bots).toHaveLength(0);
    expect(w.fairy).toBe("a");
    expect(w.restUntil).toBe(w.tick + 60);
  });

  it("bots flee a visible fairy and chase continuously after becoming fairy", () => {
    const w = new World();
    w.join("a");
    w.command("a", { type: "bots", count: 1, seq: 1 });
    const a = w.seats.get("a")!,
      bot = w.bots[0];
    a.position = { x: 1500, y: 2300 };
    bot.position = { x: 1700, y: 2300 };
    w.command("a", { type: "mode", mode: "tag", seq: 2 });
    const separation = () =>
      Math.hypot(a.position.x - bot.position.x, a.position.y - bot.position.y);
    const beforeFlee = separation();
    for (let i = 0; i < 10; i++) {
      w.step();
      expect(bot.moving).toBe(true);
    }
    expect(separation()).toBeGreaterThan(beforeFlee);
    bot.position = { x: 1550, y: 2300 };
    w.command("a", { type: "tag", seq: 3 });
    expect(w.seats.get(w.fairy!)?.id).toBe(bot.id);
    a.position = { x: 1750, y: 2300 };
    for (let i = 0; i < 59; i++) w.step();
    const beforeChase = separation();
    for (let i = 0; i < 10; i++) {
      w.step();
      expect(bot.moving).toBe(true);
    }
    expect(separation()).toBeLessThan(beforeChase);
  });

  it("bounds expensive failed route searches while reacting immediately to sight loss", () => {
    const direct = vi
      .spyOn(navigation, "canMoveHouseDirectly")
      .mockReturnValue(false);
    const route = vi
      .spyOn(navigation, "nextHouseWaypoint")
      .mockReturnValue(null);
    try {
      const w = new World();
      w.join("a");
      w.command("a", { type: "bots", count: 1, seq: 1 });
      const a = w.seats.get("a")!,
        bot = w.bots[0];
      a.position = { x: 1500, y: 2300 };
      bot.position = { x: 1700, y: 2300 };
      w.command("a", { type: "mode", mode: "tag", seq: 2 });
      w.step();
      const first = route.mock.calls.length;
      expect(first).toBeGreaterThan(0);
      for (let i = 0; i < 10; i++) w.step();
      expect(route).toHaveBeenCalledTimes(first);
      a.position = { x: 2425, y: 1800 };
      w.step();
      expect(bot.planContext).toContain(":false:");
    } finally {
      direct.mockRestore();
      route.mockRestore();
    }
  });
});
