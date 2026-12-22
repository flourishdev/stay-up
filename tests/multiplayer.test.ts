import {
  houseGeometry,
  houseDoors,
  initialHouseDoorStates,
  houseMovementSolids,
  moveInHouse,
  displacement,
} from "../packages/shared/house-simulation";
import { describe, it, expect } from "vitest";
import { World } from "../apps/server/src/world";
import { FixedClock, validCommand } from "../packages/shared/room";
function room() {
  const w = new World();
  for (const k of ["a", "b", "c"]) expect(w.join(k)).toBe(true);
  return w;
}
describe("private house rooms", () => {
  it("matches offline movement on every tick through turns and collisions", () => {
    const w = room();
    const solids = houseMovementSolids(houseGeometry);
    const states = initialHouseDoorStates(houseDoors);
    let expected = { ...w.seats.get("a")!.position };
    let seq = 0;
    for (const [x, y] of [
      [1, 0],
      [1, 1],
      [0, -1],
      [-1, 0],
    ]) {
      for (let i = 0; i < 100; i++) {
        w.command("a", { type: "move", seq: ++seq, x, y });
        w.step();
        expected = moveInHouse(
          houseGeometry,
          solids,
          houseDoors,
          states,
          expected,
          displacement(x, y, 1 / 30),
          24,
          (w.tick * 1000) / 30,
          true,
        );
        expect(w.seats.get("a")!.position).toEqual(expected);
      }
    }
  });
  it("caps catch-up and yields the same movement for different frame schedules", () => {
    const simulate = (times: number[]) => {
      const w = room(),
        clock = new FixedClock();
      w.command("a", { type: "move", seq: 1, x: 1, y: 1 });
      for (const t of times) clock.advance(t, () => w.step());
      return [w.tick, w.seats.get("a")?.position];
    };
    expect(simulate([10000])).toEqual(simulate([50, 50, 50, 50]));
    expect(simulate([200])[0]).toBe(6);
  });
  it("counts dropped seats and bots, transfers host only to connected humans", () => {
    const w = room();
    const fill = { type: "bots", seq: 1, count: 5 };
    expect(w.command("b", fill)).toBe(false);
    expect(w.command("a", fill)).toBe(true);
    w.drop("a");
    expect(w.join("d")).toBe(true);
    expect(w.bots).toHaveLength(4);
    w.remove("d");
    expect(w.command("b", fill)).toBe(false);
    expect(w.command("b", { ...fill, seq: 2, count: 6 })).toBe(false);
    expect(w.resume("a")).toBe(true);
    expect(w.resume("a")).toBe(false);
    expect(w.view("b").host).toBe(true);
    expect(w.view("a")).not.toHaveProperty("bots");
    w.drop("b");
    expect(w.view("c").host).toBe(true);
    w.drop("c");
    w.drop("a");
    w.step();
    expect(w.tick).toBe(0);
    expect(w.join("d")).toBe(false);
    expect(w.resume("b")).toBe(true);
    expect(w.view("b").host).toBe(true);
    w.remove("a");
    expect(w.resume("a")).toBe(false);
    expect(w.join("d")).toBe(true);
  });
  it("freezes dropped movement, rejects stale commands and neutralizes stalled input", () => {
    const w = room(),
      cmd = { type: "move", seq: 2, x: 1, y: 0 };
    expect(w.command("x", cmd)).toBe(false);
    expect(w.command("a", cmd)).toBe(true);
    expect(w.command("a", { ...cmd, seq: 1, x: -1 })).toBe(false);
    w.step();
    w.drop("a");
    const p = w.seats.get("a")!,
      pos = p.position;
    w.step();
    w.resume("a");
    w.step();
    expect(p.position).toEqual(pos);
    w.command("a", { ...cmd, seq: 3 });
    for (let i = 0; i < 16; i++) w.step();
    expect(p.moving).toBe(false);
  });
  it("resolves competing doors once and removes concealed actors even on resume", () => {
    const w = room(),
      a = w.seats.get("a")!,
      b = w.seats.get("b")!;
    a.position = { x: 2425, y: 1800 };
    b.position = { x: 2510, y: 1800 };
    const door = { type: "door", seq: 1 };
    expect(w.command("c", door)).toBe(false);
    for (const k of ["a", "b"]) expect(w.command(k, door)).toBe(true);
    w.step();
    expect(w.states.space.kind).toBe("closing");
    expect(w.view("a").players.map((p) => p.id)).toContain(b.id);
    w.drop("a");
    for (let i = 0; i < 31; i++) w.step();
    w.resume("a");
    const view = w.view("a");
    expect(view.doors.find((d) => d.id === "space")?.fraction).toBe(0);
    expect(JSON.stringify(view)).not.toContain(b.id);
    expect(Object.keys(view.players[0]).sort()).toEqual([
      "appearance",
      "facing",
      "id",
      "moving",
      "position",
    ]);
    expect(w.command("b", { ...door, seq: 2 })).toBe(true);
    w.step();
    expect(w.view("a").players.map((p) => p.id)).toContain(b.id);
  });
  it("consumes denied sequences and drops queued door actions", () => {
    const w = room(),
      intent = { type: "door", seq: 1 };
    expect(w.command("a", intent)).toBe(false);
    w.seats.get("a")!.position = { x: 2425, y: 1800 };
    expect(w.command("a", intent)).toBe(false);
    expect(w.command("a", { ...intent, seq: 2 })).toBe(true);
    w.drop("a");
    w.resume("a");
    w.step();
    expect(w.states.space.kind).toBe("open");
  });
  it("rejects invalid or impersonating commands", () => {
    for (const c of [
      null,
      [],
      { type: "door", seq: 0 },
      { type: "door", seq: 1, seat: "b" },
      { type: "bots", seq: 1, count: 8 },
      { type: "bots", seq: 1, count: 1.5 },
      { type: "move", seq: 1, x: Infinity, y: 1 },
      { type: "move", seq: 1, x: 1, y: 1, position: {} },
    ])
      expect(validCommand(c)).toBe(false);
  });
});
