import { randomUUID } from "node:crypto";
import {
  validCommand,
  characterAppearances,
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
import { tagRange } from "../../game/src/fairy-tag";
import {
  canMoveHouseDirectly,
  nextHouseWaypoint,
} from "../../game/src/house-navigation";
import { houseFleeWaypoint } from "../../game/src/house-bot-flee";
const solids = houseMovementSolids(map),
  walls = houseStaticSightBlockers(map);
function seat(
  slot: number,
  bot: boolean,
  appearance: (typeof characterAppearances)[number],
) {
  return {
    id: randomUUID(),
    slot,
    bot,
    appearance,
    position: { ...spawns[slot] },
    online: true,
    seq: 0,
    facing: 1,
    moving: false,
    door: false,
    until: 0,
    input: { x: 0, y: 0 },
    waypoint: null as Point | null,
    nextPlan: 0,
    planContext: "",
    planStopped: false,
  };
}
type Seat = ReturnType<typeof seat>;
export class World {
  seats = new Map<string, Seat>();
  order: string[] = [];
  tick = 0;
  mode: "free" | "tag" = "free";
  fairy: string | null = null;
  restUntil = 0;
  private casts: {
    actor: string;
    target: string;
    from: Point;
    to: Point;
    started: number;
    viewers: Set<string>;
  }[] = [];
  states = initialHouseDoorStates(doors);
  get bots() {
    return [...this.seats.values()].filter((p) => p.bot);
  }
  join(key: string, bot = false) {
    if (this.seats.has(key) || (!this.order.length && this.seats.size > 0))
      return false;
    if (this.seats.size >= 8) {
      if (bot) return false;
      const removable = [...this.seats.entries()]
        .filter(([, player]) => player.bot)
        .sort((a, b) => b[1].slot - a[1].slot)[0];
      if (!removable) return false;
      this.remove(removable[0]);
    }
    const slot = spawns.findIndex(
      (_, i) => ![...this.seats.values()].some((p) => p.slot === i),
    );
    const appearance = characterAppearances.find(
      (candidate) =>
        ![...this.seats.values()].some((p) => p.appearance === candidate),
    );
    if (slot < 0 || !appearance) return false;
    this.seats.set(key, seat(slot, bot, appearance));
    if (!bot) this.order.push(key);
    return true;
  }
  drop(key: string) {
    const p = this.seats.get(key);
    if (!p) return;
    this.order = this.order.filter((k) => k !== key);
    for (const cast of this.casts) {
      if (cast.actor === key || cast.target === key) cast.viewers.clear();
      else cast.viewers.delete(key);
    }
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
    if (this.mode === "tag" && !this.fairy) this.fairy = key;
    return true;
  }
  remove(key: string) {
    this.drop(key);
    this.seats.delete(key);
    if (this.fairy === key) {
      this.fairy =
        [...this.seats.entries()]
          .filter(([, p]) => p.online)
          .sort((a, b) => a[1].slot - b[1].slot)[0]?.[0] ?? null;
      this.restUntil = this.fairy ? this.tick + 60 : 0;
    }
  }
  command(key: string, c: unknown) {
    const p = this.seats.get(key);
    if (!p?.online || p.bot || !validCommand(c) || c.seq <= p.seq) return false;
    // A denied intent cannot become valid on replay after promotion or movement.
    p.seq = c.seq;
    if (c.type === "mode") {
      if (this.order[0] !== key) return false;
      if (this.mode !== c.mode) {
        this.mode = c.mode;
        this.fairy = c.mode === "tag" ? key : null;
        this.restUntil = 0;
        this.casts = [];
        for (const seat of this.seats.values()) {
          seat.input = { x: 0, y: 0 };
          seat.waypoint = null;
          seat.nextPlan = 0;
          seat.planContext = "";
          seat.planStopped = false;
        }
      }
    } else if (c.type === "tag") {
      if (
        this.mode !== "tag" ||
        this.fairy !== key ||
        this.tick < this.restUntil
      )
        return false;
      this.tryTag(key);
    } else if (c.type === "appearance") {
      const occupant = [...this.seats.values()].find(
        (other) => other !== p && other.appearance === c.appearance,
      );
      if (occupant && !occupant.bot) return false;
      if (occupant) occupant.appearance = p.appearance;
      p.appearance = c.appearance;
    } else if (c.type === "bots") {
      const bots = this.bots;
      if (this.order[0] !== key || this.seats.size - bots.length + c.count > 8)
        return false;
      for (const [k, b] of this.seats)
        if (b.bot && this.bots.length > c.count) this.remove(k);
      for (let i = bots.length; i < c.count; i++) this.join(randomUUID(), true);
    } else if (c.type === "door") {
      if (
        this.mode === "tag" &&
        this.fairy === key &&
        this.tick < this.restUntil
      )
        return false;
      if (!nearbyHouseDoor(doors, p.position, 60)) return false;
      p.door = true;
    } else {
      if (
        this.mode === "tag" &&
        this.fairy === key &&
        this.tick < this.restUntil
      )
        return false;
      p.input = { x: c.x, y: c.y };
      p.until = this.tick + 15;
    }
    return true;
  }
  private tryTag(key: string) {
    const actor = this.seats.get(key);
    if (
      !actor?.online ||
      this.mode !== "tag" ||
      this.fairy !== key ||
      this.tick < this.restUntil
    )
      return;
    const blockers = houseActiveSightBlockers(
      walls,
      doors,
      this.states,
      this.tick / 30,
    );
    const target = [...this.seats.entries()]
      .filter(
        ([k, p]) =>
          k !== key &&
          p.online &&
          houseCanSee(actor.position, p.position, blockers),
      )
      .map(([k, p]) => ({
        key: k,
        seat: p,
        distance: Math.hypot(
          p.position.x - actor.position.x,
          p.position.y - actor.position.y,
        ),
      }))
      .filter((p) => p.distance <= tagRange)
      .sort((a, b) => a.distance - b.distance || a.seat.slot - b.seat.slot)[0];
    if (!target) return;
    const viewers = new Set(
      [...this.seats.entries()]
        .filter(
          ([, p]) =>
            p.online &&
            !p.bot &&
            houseCanSee(p.position, actor.position, blockers) &&
            houseCanSee(p.position, target.seat.position, blockers),
        )
        .map(([k]) => k),
    );
    this.casts.push({
      actor: key,
      target: target.key,
      from: { ...actor.position },
      to: { ...target.seat.position },
      started: this.tick,
      viewers,
    });
    this.fairy = target.key;
    this.restUntil = this.tick + 60;
    target.seat.input = { x: 0, y: 0 };
    target.seat.moving = false;
    target.seat.door = false;
    target.seat.waypoint = null;
  }
  step() {
    if (!this.order.length) return;
    const now = ++this.tick / 30;
    this.casts = this.casts.filter((c) => this.tick - c.started < 30);
    for (const d of doors) {
      const old = this.states[d.id],
        next = advanceDoor(old, now);
      if (old === next) continue;
      if (old.kind === "closing" && next.kind === "closed")
        for (const p of this.seats.values())
          p.position = resolveClosingHouseDoor(map, solids, d, p.position, 24);
      this.states = { ...this.states, [d.id]: next };
    }
    for (const [key, p] of this.seats) {
      if (!p.online) continue;
      if (
        this.mode === "tag" &&
        this.fairy === key &&
        this.tick < this.restUntil
      ) {
        p.input = { x: 0, y: 0 };
        p.door = false;
        continue;
      }
      if (p.bot && (this.tick === 1 || this.tick % 36 === 0 || !p.moving)) {
        const angle =
          p.slot * 2.4 +
          Math.floor(this.tick / 36) * 1.8 +
          (p.moving ? 0 : this.tick * 0.67);
        p.input = { x: Math.cos(angle), y: Math.sin(angle) };
        const d = nearbyHouseDoor(doors, p.position, 60);
        p.door = !!d && this.states[d.id].kind === "closed";
      }
      if (this.mode === "tag" && p.bot) {
        const fairy = this.fairy ? this.seats.get(this.fairy) : undefined;
        const blockers = houseActiveSightBlockers(
          walls,
          doors,
          this.states,
          now,
        );
        const route = (target: Point) =>
          canMoveHouseDirectly(p.position, target, this.states, now)
            ? target
            : nextHouseWaypoint(p.position, target, this.states, now);
        const nearest =
          this.fairy === key
            ? [...this.seats.entries()]
                .filter(
                  ([k, other]) =>
                    k !== key &&
                    other.online &&
                    houseCanSee(p.position, other.position, blockers),
                )
                .map(([, other]) => other)
                .sort(
                  (a, b) =>
                    Math.hypot(
                      a.position.x - p.position.x,
                      a.position.y - p.position.y,
                    ) -
                      Math.hypot(
                        b.position.x - p.position.x,
                        b.position.y - p.position.y,
                      ) || a.slot - b.slot,
                )[0]
            : undefined;
        const seesFairy = Boolean(
          this.fairy !== key &&
          fairy?.online &&
          this.tick >= this.restUntil &&
          houseCanSee(p.position, fairy.position, blockers),
        );
        const context = `${this.fairy ?? "none"}:${this.fairy === key ? "chase" : "child"}:${nearest ? "target" : "none"}:${seesFairy}:${doors.map((d) => this.states[d.id].kind).join(",")}`;
        if (this.tick >= p.nextPlan || p.planContext !== context) {
          p.nextPlan = this.tick + 12;
          p.planContext = context;
          if (this.fairy === key) {
            p.waypoint = nearest ? route(nearest.position) : null;
          } else if (seesFairy && fairy) {
            p.waypoint = houseFleeWaypoint(
              p.position,
              fairy.position,
              blockers,
              route,
            );
          } else p.waypoint = null;
          p.planStopped = !p.waypoint && Boolean(seesFairy || nearest);
        }
        if (p.waypoint) {
          const dx = p.waypoint.x - p.position.x,
            dy = p.waypoint.y - p.position.y,
            dist = Math.hypot(dx, dy);
          if (dist < 7) p.waypoint = null;
          else p.input = { x: dx / dist, y: dy / dist };
        }
        if (p.planStopped) p.input = { x: 0, y: 0 };
        if (this.fairy === key) this.tryTag(key);
      }
      if (p.door) {
        const d = nearbyHouseDoor(doors, p.position, 60);
        if (d) this.states = toggleHouseDoor(this.states, d.id, now);
        p.door = false;
      }
    }
    for (const [key, p] of this.seats) {
      if (!p.online) continue;
      if (
        this.mode === "tag" &&
        this.fairy === key &&
        this.tick < this.restUntil
      ) {
        p.moving = false;
        continue;
      }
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
    // Visibility may disappear and return between two network snapshots.
    // Once lost, a past cast is never replayed to that recipient.
    const blockers = houseActiveSightBlockers(walls, doors, this.states, now);
    for (const cast of this.casts) {
      const actor = this.seats.get(cast.actor),
        target = this.seats.get(cast.target);
      for (const key of cast.viewers) {
        const viewer = this.seats.get(key);
        if (
          !viewer?.online ||
          !actor?.online ||
          !target?.online ||
          !houseCanSee(viewer.position, cast.from, blockers) ||
          !houseCanSee(viewer.position, cast.to, blockers) ||
          !houseCanSee(viewer.position, actor.position, blockers) ||
          !houseCanSee(viewer.position, target.position, blockers)
        )
          cast.viewers.delete(key);
      }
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
    const allowedCasts = this.casts.filter((cast) => {
      const actor = this.seats.get(cast.actor),
        target = this.seats.get(cast.target);
      const allowed =
        cast.viewers.has(key) &&
        actor?.online &&
        target?.online &&
        visible(cast.from) &&
        visible(cast.to) &&
        visible(actor.position) &&
        visible(target.position);
      if (!allowed) cast.viewers.delete(key);
      return allowed;
    });
    return {
      tick: this.tick,
      ack: self.seq,
      self: self.id,
      host,
      mode: this.mode,
      ...(this.mode === "tag"
        ? {
            effects: allowedCasts.map((cast) => ({
              actor: this.seats.get(cast.actor)!.id,
              target: this.seats.get(cast.target)!.id,
              from: { ...cast.from },
              to: { ...cast.to },
              started: cast.started,
            })),
          }
        : {}),
      ...(host ? { bots: this.bots.length } : {}),
      viewport,
      players: [...this.seats.values()]
        .filter((p) => p === self || visible(p.position))
        .map((p) => ({
          ...(() => {
            const { id, position, appearance, facing, moving } = p;
            return {
              id,
              position: { ...position },
              appearance,
              facing,
              moving,
            };
          })(),
          ...(this.mode === "tag"
            ? {
                fairy: this.fairy !== null && this.seats.get(this.fairy) === p,
                restUntil:
                  this.fairy !== null && this.seats.get(this.fairy) === p
                    ? this.restUntil
                    : 0,
                castingUntil: allowedCasts.some(
                  (c) => this.seats.get(c.actor) === p,
                )
                  ? Math.max(
                      ...allowedCasts
                        .filter((c) => this.seats.get(c.actor) === p)
                        .map((c) => c.started + 30),
                    )
                  : 0,
              }
            : {}),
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
