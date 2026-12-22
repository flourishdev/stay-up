import { randomUUID } from "node:crypto";
import {
  validCommand,
  type View,
  type Point,
} from "../../../packages/shared/room";
import {
  advanceDoor,
  doorOpenFraction,
  initialHouseDoorStates,
  nearbyHouseDoor,
  toggleHouseDoor,
  houseMovementSolids,
  moveInHouse,
  resolveClosingHouseDoor,
  displacement,
  houseGeometry as map,
  houseDoors as doors,
} from "../../../packages/shared/house-simulation";
import { houseSpawnPoints as spawns } from "../../game/src/house-tag";
import {
  houseStaticSightBlockers,
  houseActiveSightBlockers,
  houseCanSee,
  clipHouseSightBlockers,
} from "../../game/src/house-visibility";
import { visibilityPolygon } from "../../game/src/visibility-polygon";
const solids = houseMovementSolids(map),
  walls = houseStaticSightBlockers(map);
const skins = ["lavender", "rocket", "sunset", "flower", "teal"];
function seat(slot: number, bot: boolean) {
  return {
    id: randomUUID(),
    slot,
    bot,
    position: { ...spawns[slot] },
    online: true,
    seq: 0,
    facing: 1,
    moving: false,
    door: false,
    until: 0,
    input: { x: 0, y: 0 },
  };
}
type Seat = ReturnType<typeof seat>;
export class World {
  seats = new Map<string, Seat>();
  order: string[] = [];
  tick = 0;
  states = initialHouseDoorStates(doors);
  get bots() {
    return [...this.seats.values()].filter((p) => p.bot);
  }
  join(key: string, bot = false) {
    if (
      this.seats.has(key) ||
      this.seats.size >= 8 ||
      (!this.order.length && this.seats.size > 0)
    )
      return false;
    const slot = spawns.findIndex(
      (_, i) => ![...this.seats.values()].some((p) => p.slot === i),
    );
    this.seats.set(key, seat(slot, bot));
    if (!bot) this.order.push(key);
    return true;
  }
  drop(key: string) {
    const p = this.seats.get(key);
    if (!p) return;
    this.order = this.order.filter((k) => k !== key);
    Object.assign(p, {
      online: false,
      door: false,
      moving: false,
      input: { x: 0, y: 0 },
    });
  }
  resume(key: string) {
    const p = this.seats.get(key);
    if (!p || p.bot || p.online) return false;
    p.online = true;
    this.order.push(key);
    return true;
  }
  remove(key: string) {
    this.drop(key);
    this.seats.delete(key);
  }
  command(key: string, c: unknown) {
    const p = this.seats.get(key);
    if (!p?.online || p.bot || !validCommand(c) || c.seq <= p.seq) return false;
    // A denied intent cannot become valid on replay after promotion or movement.
    p.seq = c.seq;
    if (c.type === "bots") {
      const bots = this.bots;
      if (this.order[0] !== key || this.seats.size - bots.length + c.count > 8)
        return false;
      for (const [k, b] of this.seats)
        if (b.bot && this.bots.length > c.count) this.remove(k);
      for (let i = bots.length; i < c.count; i++) this.join(randomUUID(), true);
    } else if (c.type === "door") {
      if (!nearbyHouseDoor(doors, p.position, 60)) return false;
      p.door = true;
    } else {
      p.input = { x: c.x, y: c.y };
      p.until = this.tick + 15;
    }
    return true;
  }
  step() {
    if (!this.order.length) return;
    const now = ++this.tick / 30;
    for (const d of doors) {
      const old = this.states[d.id],
        next = advanceDoor(old, now);
      if (old === next) continue;
      if (old.kind === "closing" && next.kind === "closed")
        for (const p of this.seats.values())
          p.position = resolveClosingHouseDoor(map, solids, d, p.position, 24);
      this.states = { ...this.states, [d.id]: next };
    }
    for (const p of this.seats.values()) {
      if (!p.online) continue;
      if (p.bot && (this.tick === 1 || this.tick % 36 === 0 || !p.moving)) {
        const angle =
          p.slot * 2.4 +
          Math.floor(this.tick / 36) * 1.8 +
          (p.moving ? 0 : this.tick * 0.67);
        p.input = { x: Math.cos(angle), y: Math.sin(angle) };
        const d = nearbyHouseDoor(doors, p.position, 60);
        p.door = !!d && this.states[d.id].kind === "closed";
      }
      if (p.door) {
        const d = nearbyHouseDoor(doors, p.position, 60);
        if (d) this.states = toggleHouseDoor(this.states, d.id, now);
        p.door = false;
      }
    }
    for (const p of this.seats.values()) {
      if (!p.online) continue;
      if (!p.bot && this.tick > p.until) p.input = { x: 0, y: 0 };
      const { x, y } = p.input;
      const old = p.position;
      p.position = moveInHouse(
        map,
        solids,
        doors,
        this.states,
        old,
        displacement(x, y, 1 / 30),
        24,
        now,
        true,
      );
      p.moving = p.position.x !== old.x || p.position.y !== old.y;
      if (x) p.facing = Math.sign(x);
    }
  }
  view(key: string): View {
    const self = this.seats.get(key);
    if (!self?.online || self.bot) throw new Error("No recipient");
    const now = this.tick / 30,
      pos = self.position;
    const blockers = houseActiveSightBlockers(walls, doors, this.states, now);
    const viewport = {
      x: Math.max(0, Math.min(map.width - 800, pos.x - 400)),
      y: Math.max(0, Math.min(map.height - 510, pos.y - 255)),
      width: 800,
      height: 510,
    };
    const visible = (target: Point) => houseCanSee(pos, target, blockers);
    const host = this.order[0] === key;
    return {
      tick: this.tick,
      ack: self.seq,
      self: self.id,
      host,
      ...(host ? { bots: this.bots.length } : {}),
      viewport,
      players: [...this.seats.values()]
        .filter((p) => p === self || visible(p.position))
        .map(({ id, position, slot, facing, moving }) => ({
          id,
          position: { ...position },
          appearance: skins[slot % 5],
          facing,
          moving,
        })),
      doors: doors
        .filter((d) =>
          houseCanSee(
            pos,
            { x: (d.start.x + d.end.x) / 2, y: (d.start.y + d.end.y) / 2 },
            houseActiveSightBlockers(
              walls,
              doors.filter((o) => o !== d),
              this.states,
              now,
            ),
          ),
        )
        .map(({ id, start, end }) => ({
          id,
          start,
          end,
          fraction: doorOpenFraction(this.states[id], now),
        })),
      polygon: visibilityPolygon(
        pos,
        viewport,
        clipHouseSightBlockers(blockers, viewport),
      ),
    };
  }
}
