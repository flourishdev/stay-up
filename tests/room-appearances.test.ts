import { describe, expect, it } from "vitest";
import { World } from "../apps/server/src/world";
import { characterAppearances, validCommand } from "../packages/shared/room";

describe("private room character choices", () => {
  it("replaces a bot for each human join without displacing reserved humans", () => {
    const w = new World();
    w.join("host");
    expect(w.command("host", { type: "bots", count: 7, seq: 1 })).toBe(true);
    expect(w.join("guest")).toBe(true);
    expect(w.bots).toHaveLength(6);
    expect(w.seats.size).toBe(8);
    w.drop("guest");
    for (let i = 0; i < 6; i++) expect(w.join(`human-${i}`)).toBe(true);
    expect(w.bots).toHaveLength(0);
    expect(w.seats.size).toBe(8);
    expect(w.join("overflow")).toBe(false);
    expect(w.resume("guest")).toBe(true);
    expect(new Set([...w.seats.values()].map((p) => p.appearance)).size).toBe(
      8,
    );
  });

  it("reassigns fairy correctly when the arriving human displaces the fairy bot", () => {
    const w = new World();
    w.join("host");
    expect(w.command("host", { type: "bots", count: 7, seq: 1 })).toBe(true);
    w.mode = "tag";
    const displaced = [...w.seats.entries()].find(
      ([, p]) => p.bot && p.slot === 7,
    )!;
    w.fairy = displaced[0];
    expect(w.join("newcomer")).toBe(true);
    expect(w.seats.has(displaced[0])).toBe(false);
    expect(w.fairy).toBe("host");
    expect(w.restUntil).toBe(w.tick + 60);
    expect(w.seats.size).toBe(8);
  });
  it("keeps eight seats unique, allows taking a bot's character, and releases bot reservations", () => {
    const w = new World();
    expect(w.join("host")).toBe(true);
    expect(w.command("host", { type: "bots", count: 7, seq: 1 })).toBe(true);
    const host = w.seats.get("host")!;
    const bot = w.bots.find((p) => p.appearance === "berry")!;
    const original = host.appearance;
    expect(
      w.command("host", { type: "appearance", appearance: "berry", seq: 2 }),
    ).toBe(true);
    expect(host.appearance).toBe("berry");
    expect(bot.appearance).toBe(original);
    expect(new Set([...w.seats.values()].map((p) => p.appearance)).size).toBe(
      8,
    );
    expect(
      w.command("host", { type: "appearance", appearance: "berry", seq: 3 }),
    ).toBe(true);
    expect(w.command("host", { type: "bots", count: 0, seq: 4 })).toBe(true);
    expect(w.join("guest")).toBe(true);
    expect(w.seats.get("guest")!.appearance).not.toBe("berry");
  });

  it("reserves dropped human characters and resolves competing selections atomically", () => {
    const w = new World();
    w.join("a");
    w.join("b");
    w.join("c");
    expect(
      w.command("a", { type: "appearance", appearance: "sky", seq: 1 }),
    ).toBe(true);
    expect(
      w.command("b", { type: "appearance", appearance: "sky", seq: 1 }),
    ).toBe(false);
    w.drop("a");
    expect(
      w.command("c", { type: "appearance", appearance: "sky", seq: 1 }),
    ).toBe(false);
    expect(w.resume("a")).toBe(true);
    expect(w.seats.get("a")!.appearance).toBe("sky");
    w.remove("a");
    expect(
      w.command("b", { type: "appearance", appearance: "sky", seq: 2 }),
    ).toBe(true);
    expect(
      w.command("c", { type: "appearance", appearance: "sky", seq: 2 }),
    ).toBe(false);
    expect(new Set([...w.seats.values()].map((p) => p.appearance)).size).toBe(
      w.seats.size,
    );
  });

  it("allocates a genuinely unused appearance when a slot's default was selected", () => {
    const w = new World();
    w.join("a");
    expect(
      w.command("a", { type: "appearance", appearance: "rocket", seq: 1 }),
    ).toBe(true);
    expect(w.join("b")).toBe(true);
    expect(w.seats.get("b")!.appearance).not.toBe("rocket");
  });
  it("uses unique defaults, rejects occupied choices, and rejects forged or stale requests", () => {
    const world = new World();
    expect(world.join("host")).toBe(true);
    expect(world.join("guest")).toBe(true);
    expect(
      world
        .view("host")
        .players.find((p) => p.id === world.seats.get("host")!.id)?.appearance,
    ).toBe("lavender");
    expect(
      world
        .view("guest")
        .players.find((p) => p.id === world.seats.get("guest")!.id)?.appearance,
    ).toBe("rocket");
    expect(
      world.command("guest", {
        type: "appearance",
        appearance: "flower",
        seq: 1,
      }),
    ).toBe(true);
    expect(
      world.command("host", {
        type: "appearance",
        appearance: "flower",
        seq: 1,
      }),
    ).toBe(false);
    expect(world.seats.get("guest")!.appearance).toBe("flower");
    expect(world.seats.get("host")!.appearance).toBe("lavender");
    expect(
      world.command("guest", {
        type: "appearance",
        appearance: "rocket",
        seq: 1,
      }),
    ).toBe(false);
    expect(
      world.command("missing", {
        type: "appearance",
        appearance: "rocket",
        seq: 2,
      }),
    ).toBe(false);
    expect(
      world.command("guest", {
        type: "appearance",
        appearance: "rocket",
        seq: 2,
        target: "host",
      }),
    ).toBe(false);
    expect(world.seats.get("host")!.appearance).toBe("lavender");
    expect(world.seats.get("guest")!.appearance).toBe("flower");
    for (const value of ["bogus", "", null, 5, {}, "__proto__"]) {
      expect(
        validCommand({ type: "appearance", appearance: value, seq: 2 }),
      ).toBe(false);
    }
    for (const appearance of characterAppearances) {
      expect(validCommand({ type: "appearance", appearance, seq: 2 })).toBe(
        true,
      );
    }
  });

  it("retains a selection across becoming and leaving fairy form and reconnect", () => {
    const world = new World();
    world.join("host");
    world.join("guest");
    const host = world.seats.get("host")!,
      guest = world.seats.get("guest")!;
    host.position = { x: 1500, y: 2300 };
    guest.position = { x: 1550, y: 2300 };
    world.command("guest", { type: "appearance", appearance: "teal", seq: 1 });
    world.command("host", { type: "mode", mode: "tag", seq: 1 });
    world.command("host", { type: "tag", seq: 2 });
    expect(world.fairy).toBe("guest");
    expect(
      world.view("host").players.find((p) => p.id === guest.id)?.appearance,
    ).toBe("teal");
    world.drop("guest");
    expect(
      world.command("guest", {
        type: "appearance",
        appearance: "rocket",
        seq: 2,
      }),
    ).toBe(false);
    expect(world.resume("guest")).toBe(true);
    expect(
      world.view("guest").players.find((p) => p.id === guest.id)?.appearance,
    ).toBe("teal");
    world.command("host", { type: "mode", mode: "free", seq: 3 });
    expect(
      world.view("host").players.find((p) => p.id === guest.id)?.appearance,
    ).toBe("teal");
  });

  it("does not expose a hidden player's selected appearance or identity", () => {
    const world = new World();
    world.join("host");
    world.join("guest");
    world.seats.get("host")!.position = { x: 1500, y: 2300 };
    world.seats.get("guest")!.position = { x: 2425, y: 1800 };
    const guest = world.seats.get("guest")!;
    world.command("guest", {
      type: "appearance",
      appearance: "flower",
      seq: 1,
    });
    expect(world.view("host").players.some((p) => p.id === guest.id)).toBe(
      false,
    );
    expect(JSON.stringify(world.view("host"))).not.toContain(guest.id);
  });
});
