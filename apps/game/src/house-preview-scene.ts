import Phaser from "phaser";
import { advanceDoor, doorOpenFraction } from "./door-transitions";
import {
  houseDoors,
  initialHouseDoorStates,
  nearbyHouseDoor,
  toggleHouseDoor,
  type HouseDoorStates,
} from "./house-doors";
import { houseGeometry, validateHouseGeometry } from "./house-geometry";
import {
  houseMovementSolids,
  moveInHouse,
  resolveClosingHouseDoor,
} from "./house-movement";
import { kidSheetFrame } from "./kid-sheet";
import layout from "./house-data/layout.json";
import {
  clipHouseSightBlockers,
  houseActiveSightBlockers,
  houseStaticSightBlockers,
} from "./house-visibility";
import { visibilityPolygon } from "./visibility-polygon";
import { botMayChase, isResting } from "./fairy-tag";
import { attemptHouseTag, startHouseTag } from "./house-tag";
import { houseCanSee } from "./house-visibility";
import { canMoveHouseDirectly, nextHouseWaypoint } from "./house-navigation";
import { fairySheetFrame } from "./fairy-sheet";
import { houseFleeWaypoint } from "./house-bot-flee";
import {
  characterAssignments,
  characters,
  type CharacterId,
} from "./characters";

const houseCharacterScale = 100 / 113;
const houseFairyScale = 100 / 95;
const houseMovementSpeed = (165 * 100) / 84;

/** A temporary solo exploration scene; fairy tag remains in the two-room mode. */
export class HousePreviewScene extends Phaser.Scene {
  private position = { x: 1270, y: 2300 };
  private readonly radius = 24;
  private readonly solids = houseMovementSolids(houseGeometry);
  private states: HouseDoorStates = initialHouseDoorStates(houseDoors);
  private elapsed = 0;
  private walkTime = 0;
  private facing = 1;
  private requestedDoor = false;
  private keys!: Phaser.Types.Input.Keyboard.CursorKeys;
  private wasd!: Record<
    "up" | "down" | "left" | "right",
    Phaser.Input.Keyboard.Key
  >;
  private sprite!: Phaser.GameObjects.Image;
  private doors!: Phaser.GameObjects.Graphics;
  private readonly staticSight = houseStaticSightBlockers(houseGeometry);
  private fogTexture!: Phaser.Textures.CanvasTexture;
  private fogSource!: CanvasRenderingContext2D;
  private fogImage!: Phaser.GameObjects.Image;
  private fogUpdatedAt = -Infinity;
  private fogKey = "";
  private tagState = startHouseTag(2);
  private tagRequested = false;
  private readonly bots = new Map<string, Phaser.GameObjects.Image>();
  private readonly botWaypoints = new Map<string, { x: number; y: number }>();
  private readonly botsNeedingWaypoint = new Set<string>();
  private readonly botFleeing = new Set<string>();
  private nextBotUpdate = 0;
  private botPlanIndex = 0;
  private appearances: CharacterId[] = characterAssignments("lavender", 2);
  private controls!: HTMLElement;
  private castEffect!: Phaser.GameObjects.Graphics;
  private cast?: {
    actorId: string;
    from: { x: number; y: number };
    to: { x: number; y: number };
    started: number;
  };

  constructor() {
    super("house-preview");
  }

  preload() {
    for (let row = 0; row < 2; row++)
      for (let col = 0; col < 2; col++)
        this.load.image(
          `house-${row}-${col}`,
          `./art/house-preview/tile-${row}-${col}.png`,
        );
    for (const object of layout.objects)
      this.load.image(
        `house-prop-${object.id}`,
        `./art/house-preview/prop-${object.id}.png`,
      );
    for (const character of characters)
      this.load.spritesheet(
        `house-${character.id}`,
        `./art/${character.id}-new-sheet.png`,
        {
          frameWidth: 128,
          frameHeight: 128,
        },
      );
    this.load.spritesheet("house-fairy", "./art/fairy-new-sheet.png", {
      frameWidth: 128,
      frameHeight: 128,
    });
  }

  create() {
    validateHouseGeometry(houseGeometry);
    const keyboard = this.input.keyboard;
    if (!keyboard) throw new Error("Keyboard input is unavailable.");
    const controls = document.getElementById("house-controls");
    const restart = document.getElementById("house-restart");
    if (!controls || !(restart instanceof HTMLButtonElement))
      throw new Error("Missing house controls.");
    this.controls = controls;
    this.keys = keyboard.createCursorKeys();
    this.wasd = {
      up: keyboard.addKey("W"),
      down: keyboard.addKey("S"),
      left: keyboard.addKey("A"),
      right: keyboard.addKey("D"),
    };
    const focusControls = () => {
      this.requestedDoor = false;
      this.tagRequested = false;
      keyboard.resetKeys();
      keyboard.disableGlobalCapture();
    };
    const leaveControls = (event: FocusEvent) => {
      if (
        event.relatedTarget instanceof Node &&
        controls.contains(event.relatedTarget)
      )
        return;
      keyboard.resetKeys();
      keyboard.enableGlobalCapture();
    };
    const focusGame = () => {
      if (
        document.activeElement instanceof HTMLElement &&
        controls.contains(document.activeElement)
      )
        document.activeElement.blur();
    };
    controls.addEventListener("focusin", focusControls);
    controls.addEventListener("focusout", leaveControls);
    this.input.on("pointerdown", focusGame);
    const requestDoor = (event: KeyboardEvent) => {
      if (!event.repeat && !controls.contains(document.activeElement))
        this.requestedDoor = true;
    };
    const requestTag = (event: KeyboardEvent) => {
      if (!event.repeat && !controls.contains(document.activeElement))
        this.tagRequested = true;
    };
    keyboard.on("keydown-F", requestDoor);
    keyboard.on("keydown-SPACE", requestTag);
    this.events.once("shutdown", () => {
      controls.removeEventListener("focusin", focusControls);
      controls.removeEventListener("focusout", leaveControls);
      keyboard.off("keydown-F", requestDoor);
      keyboard.off("keydown-SPACE", requestTag);
      this.input.off("pointerdown", focusGame);
      keyboard.enableGlobalCapture();
    });
    for (let row = 0; row < 2; row++)
      for (let col = 0; col < 2; col++)
        this.add
          .image(col * 1950, row * 2356, `house-${row}-${col}`)
          .setOrigin(0)
          .setDepth(-100);
    for (const object of layout.objects) {
      const parent =
        "parentId" in object
          ? layout.objects.find((candidate) => candidate.id === object.parentId)
          : undefined;
      const anchor = parent ?? object;
      const depth = anchor.footprint
        ? anchor.footprint.y + anchor.footprint.height
        : anchor.y + anchor.height;
      this.add
        .image(object.x, object.y, `house-prop-${object.id}`)
        .setOrigin(0)
        .setDepth(depth + (parent ? 0.01 : 0));
    }
    this.doors = this.add.graphics().setDepth(1);
    this.castEffect = this.add.graphics().setDepth(99999);
    this.sprite = this.add
      .image(this.position.x, this.position.y, "house-lavender", 0)
      .setOrigin(0.5, 120 / 128)
      .setScale(houseCharacterScale)
      .setDepth(this.position.y);
    const reset = () => this.resetTagSession();
    restart.addEventListener("click", reset);
    this.events.once("shutdown", () =>
      restart.removeEventListener("click", reset),
    );
    this.resetTagSession();
    this.cameras.main.setBounds(
      0,
      0,
      houseGeometry.width,
      houseGeometry.height,
    );
    this.cameras.main.startFollow(this.sprite);
    const fogSource = document.createElement("canvas");
    fogSource.width = 864;
    fogSource.height = 574;
    const context = fogSource.getContext("2d");
    if (!context) throw new Error("Canvas is unavailable for fog.");
    this.fogSource = context;
    const fogTexture = this.textures.createCanvas("house-fog", 864, 574);
    if (!fogTexture) throw new Error("Unable to create house fog texture.");
    this.fogTexture = fogTexture;
    this.fogImage = this.add
      .image(0, 0, "house-fog")
      .setOrigin(0)
      .setDepth(100000);
    const status = document.getElementById("game-status");
    if (status) status.textContent = "House exploration";
    this.drawDoors();
    this.drawFog(true);
  }

  private resetTagSession() {
    const selected = document.getElementById("house-character");
    const count = document.getElementById("house-bot-count");
    if (
      !(selected instanceof HTMLSelectElement) ||
      !(count instanceof HTMLSelectElement)
    )
      throw new Error("Missing house setup.");
    const character = characters.find((item) => item.id === selected.value);
    if (!character) throw new Error("Unknown house character.");
    const botCount = Number(count.value);
    this.tagState = startHouseTag(botCount);
    this.appearances = characterAssignments(character.id, botCount);
    this.position = { ...this.tagState.participants[0].position };
    this.states = initialHouseDoorStates(houseDoors);
    this.elapsed = 0;
    this.nextBotUpdate = 0;
    this.botPlanIndex = 0;
    this.walkTime = 0;
    this.cast = undefined;
    this.fogKey = "";
    this.botWaypoints.clear();
    this.botsNeedingWaypoint.clear();
    this.botFleeing.clear();
    for (const sprite of this.bots.values()) sprite.destroy();
    this.bots.clear();
    for (const [index, participant] of this.tagState.participants
      .slice(1)
      .entries()) {
      const bot = this.add
        .image(
          participant.position.x,
          participant.position.y,
          `house-${this.appearances[index + 1]}`,
          0,
        )
        .setOrigin(0.5, 120 / 128)
        .setScale(houseCharacterScale)
        .setDepth(participant.position.y);
      this.bots.set(participant.id, bot);
    }
    this.input.keyboard?.resetKeys();
    this.requestedDoor = false;
    this.tagRequested = false;
  }

  update(_time: number, delta: number) {
    const seconds = Math.min(delta / 1000, 0.05);
    this.elapsed += seconds;
    const nextStates = { ...this.states };
    for (const door of houseDoors) {
      const before = this.states[door.id];
      const after = advanceDoor(before, this.elapsed);
      if (before.kind === "closing" && after.kind === "closed")
        this.position = resolveClosingHouseDoor(
          houseGeometry,
          this.solids,
          door,
          this.position,
          this.radius,
        );
      if (before.kind === "closing" && after.kind === "closed")
        for (const participant of this.tagState.participants)
          if (participant.id !== "human")
            participant.position = resolveClosingHouseDoor(
              houseGeometry,
              this.solids,
              door,
              participant.position,
              this.radius,
            );
      nextStates[door.id] = after;
    }
    this.states = nextStates;
    if (this.requestedDoor) {
      const door = nearbyHouseDoor(houseDoors, this.position, 60);
      if (door)
        this.states = toggleHouseDoor(this.states, door.id, this.elapsed);
      this.requestedDoor = false;
    }
    const focused = this.controls.contains(document.activeElement);
    const x = focused
      ? 0
      : Number(this.keys.right.isDown || this.wasd.right.isDown) -
        Number(this.keys.left.isDown || this.wasd.left.isDown);
    const y = focused
      ? 0
      : Number(this.keys.down.isDown || this.wasd.down.isDown) -
        Number(this.keys.up.isDown || this.wasd.up.isDown);
    const distance =
      (houseMovementSpeed * seconds) / Math.max(1, Math.hypot(x, y));
    const next = moveInHouse(
      houseGeometry,
      this.solids,
      houseDoors,
      this.states,
      this.position,
      isResting(this.tagState, "human", this.elapsed)
        ? { x: 0, y: 0 }
        : { x: x * distance, y: y * distance },
      this.radius,
      this.elapsed,
      true,
    );
    const moving = next.x !== this.position.x || next.y !== this.position.y;
    this.position = next;
    this.tagState.participants[0].position = { ...next };
    this.walkTime = moving ? this.walkTime + seconds : 0;
    if (x) this.facing = x;
    this.updateTagAndBots(seconds);
    const humanFairy =
      (this.tagState.fairyId === "human" &&
        !isResting(this.tagState, "human", this.elapsed)) ||
      (this.cast?.actorId === "human" && this.elapsed - this.cast.started < 1);
    const humanCasting =
      this.cast?.actorId === "human" && this.elapsed - this.cast.started < 1;
    this.sprite
      .setTexture(humanFairy ? "house-fairy" : `house-${this.appearances[0]}`)
      .setScale(humanFairy ? houseFairyScale : houseCharacterScale)
      .setOrigin(0.5, humanFairy ? 108 / 128 : 120 / 128)
      .setPosition(next.x, next.y)
      .setDepth(next.y)
      .setFlipX(this.facing < 0)
      .setFrame(
        humanFairy
          ? fairySheetFrame(
              humanCasting ? "cast" : moving ? "fly" : "idle",
              humanCasting && this.cast
                ? this.elapsed - this.cast.started
                : moving
                  ? this.walkTime
                  : this.elapsed,
            )
          : kidSheetFrame(
              isResting(this.tagState, "human", this.elapsed)
                ? "sleep"
                : moving
                  ? "run"
                  : "idle",
              isResting(this.tagState, "human", this.elapsed)
                ? 2 - (this.tagState.tagAvailableAt - this.elapsed)
                : moving
                  ? this.walkTime
                  : this.elapsed,
            ),
      );
    this.drawDoors();
    this.drawFog(false);
  }

  private updateTagAndBots(seconds: number) {
    const blockers = houseActiveSightBlockers(
      this.staticSight,
      houseDoors,
      this.states,
      this.elapsed,
    );
    if (this.tagRequested) this.castTag("human", blockers);
    this.tagRequested = false;
    if (
      this.botsNeedingWaypoint.size > 0 ||
      this.elapsed >= this.nextBotUpdate
    ) {
      const botParticipants = this.tagState.participants.slice(1);
      const queued = this.botsNeedingWaypoint.values().next().value;
      const selectedBot = queued
        ? botParticipants.find((participant) => participant.id === queued)
        : botParticipants[this.botPlanIndex++ % botParticipants.length];
      if (queued) this.botsNeedingWaypoint.delete(queued);
      else this.nextBotUpdate = this.elapsed + 0.75 / botParticipants.length;
      for (const bot of selectedBot ? [selectedBot] : []) {
        if (isResting(this.tagState, bot.id, this.elapsed)) continue;
        const visible =
          this.tagState.fairyId === bot.id
            ? this.tagState.participants
                .filter(
                  (other) =>
                    other.id !== bot.id &&
                    houseCanSee(bot.position, other.position, blockers),
                )
                .sort(
                  (a, b) =>
                    Math.hypot(
                      a.position.x - bot.position.x,
                      a.position.y - bot.position.y,
                    ) -
                    Math.hypot(
                      b.position.x - bot.position.x,
                      b.position.y - bot.position.y,
                    ),
                )[0]
            : undefined;
        const patrol =
          houseGeometry.standingPoints[
            (Math.floor(this.elapsed / 12) + Number(bot.id.slice(4)) * 5) %
              houseGeometry.standingPoints.length
          ];
        const target = visible?.position ?? patrol;
        const fairy = this.tagState.participants.find(
          (p) => p.id === this.tagState.fairyId,
        );
        const fleeing =
          fairy &&
          fairy.id !== bot.id &&
          !isResting(this.tagState, fairy.id, this.elapsed) &&
          houseCanSee(bot.position, fairy.position, blockers);
        const waypoint = fleeing
          ? houseFleeWaypoint(
              bot.position,
              fairy.position,
              blockers,
              (destination) =>
                canMoveHouseDirectly(
                  bot.position,
                  destination,
                  this.states,
                  this.elapsed,
                )
                  ? destination
                  : nextHouseWaypoint(
                      bot.position,
                      destination,
                      this.states,
                      this.elapsed,
                    ),
            )
          : nextHouseWaypoint(bot.position, target, this.states, this.elapsed);
        if (waypoint) {
          this.botWaypoints.set(bot.id, waypoint);
          if (fleeing) this.botFleeing.add(bot.id);
          else this.botFleeing.delete(bot.id);
        } else {
          this.botWaypoints.delete(bot.id);
          this.botFleeing.delete(bot.id);
          if (fleeing) continue;
          const candidates = houseDoors
            .filter(
              (door) =>
                advanceDoor(this.states[door.id], this.elapsed).kind ===
                "closed",
            )
            .map((door) => {
              const vertical = door.start.x === door.end.x;
              const center = {
                x: (door.start.x + door.end.x) / 2,
                y: (door.start.y + door.end.y) / 2,
              };
              const approach = vertical
                ? {
                    x: center.x + (bot.position.x < center.x ? -45 : 45),
                    y: center.y,
                  }
                : {
                    x: center.x,
                    y: center.y + (bot.position.y < center.y ? -45 : 45),
                  };
              return {
                door,
                approach,
                distance: Math.hypot(
                  bot.position.x - approach.x,
                  bot.position.y - approach.y,
                ),
              };
            })
            .sort((a, b) => a.distance - b.distance);
          for (const candidate of candidates) {
            if (nearbyHouseDoor([candidate.door], bot.position, 60)) {
              this.states = toggleHouseDoor(
                this.states,
                candidate.door.id,
                this.elapsed,
              );
              break;
            }
            const route = nextHouseWaypoint(
              bot.position,
              candidate.approach,
              this.states,
              this.elapsed,
            );
            if (route) {
              this.botWaypoints.set(bot.id, route);
              break;
            }
          }
        }
      }
    }
    for (const [index, bot] of this.tagState.participants.slice(1).entries()) {
      const sprite = this.bots.get(bot.id);
      if (!sprite) continue;
      const fairy = this.tagState.participants.find(
        (p) => p.id === this.tagState.fairyId,
      );
      const seesFairy =
        fairy &&
        fairy.id !== bot.id &&
        !isResting(this.tagState, fairy.id, this.elapsed) &&
        houseCanSee(bot.position, fairy.position, blockers);
      if (Boolean(seesFairy) !== this.botFleeing.has(bot.id)) {
        this.botWaypoints.delete(bot.id);
        this.botFleeing.delete(bot.id);
      }
      const escape = this.botWaypoints.get(bot.id);
      if (
        seesFairy &&
        escape &&
        (bot.position.x - fairy.position.x) * (escape.x - bot.position.x) +
          (bot.position.y - fairy.position.y) * (escape.y - bot.position.y) <
          0
      ) {
        this.botWaypoints.delete(bot.id);
        this.botFleeing.delete(bot.id);
      }
      const waypoint = this.botWaypoints.get(bot.id);
      let moving = false;
      if (
        waypoint &&
        !isResting(this.tagState, bot.id, this.elapsed) &&
        (this.tagState.fairyId !== bot.id ||
          botMayChase(this.tagState, bot.id, this.elapsed))
      ) {
        const dx = waypoint.x - bot.position.x,
          dy = waypoint.y - bot.position.y;
        const distance = Math.hypot(dx, dy);
        if (distance > 0.1) {
          const travel = Math.min(distance, houseMovementSpeed * seconds);
          const next = moveInHouse(
            houseGeometry,
            this.solids,
            houseDoors,
            this.states,
            bot.position,
            { x: (dx / distance) * travel, y: (dy / distance) * travel },
            this.radius,
            this.elapsed,
          );
          moving = next.x !== bot.position.x || next.y !== bot.position.y;
          bot.position = next;
          if (
            moving &&
            Math.hypot(next.x - waypoint.x, next.y - waypoint.y) < 0.1
          ) {
            this.botWaypoints.delete(bot.id);
            this.botsNeedingWaypoint.add(bot.id);
          }
          if (dx) sprite.setFlipX(dx < 0);
        }
      }
      if (
        this.tagState.fairyId === bot.id &&
        botMayChase(this.tagState, bot.id, this.elapsed)
      )
        this.castTag(bot.id, blockers);
      const resting = isResting(this.tagState, bot.id, this.elapsed);
      const casting =
        this.cast?.actorId === bot.id && this.elapsed - this.cast.started < 1;
      const fairyForm =
        (this.tagState.fairyId === bot.id && !resting) || casting;
      sprite
        .setVisible(houseCanSee(this.position, bot.position, blockers))
        .setTexture(
          fairyForm ? "house-fairy" : `house-${this.appearances[index + 1]}`,
        )
        .setScale(fairyForm ? houseFairyScale : houseCharacterScale)
        .setOrigin(0.5, fairyForm ? 108 / 128 : 120 / 128)
        .setFrame(
          fairyForm
            ? fairySheetFrame(
                casting ? "cast" : moving ? "fly" : "idle",
                casting && this.cast
                  ? this.elapsed - this.cast.started
                  : this.elapsed,
              )
            : kidSheetFrame(
                resting ? "sleep" : moving ? "run" : "idle",
                resting
                  ? 2 - (this.tagState.tagAvailableAt - this.elapsed)
                  : this.elapsed,
              ),
        )
        .setPosition(bot.position.x, bot.position.y)
        .setDepth(bot.position.y);
    }
    const status = document.getElementById("house-tag-status");
    if (status)
      status.textContent =
        this.tagState.fairyId === "human"
          ? "You are the fairy. Press Space near a visible child."
          : "A child is the fairy. Stay up!";
    this.castEffect.clear();
    if (
      this.cast &&
      this.elapsed - this.cast.started < 0.55 &&
      houseCanSee(this.position, this.cast.from, blockers) &&
      houseCanSee(this.position, this.cast.to, blockers)
    ) {
      const progress = (this.elapsed - this.cast.started) / 0.55;
      const dx = this.cast.to.x - this.cast.from.x,
        dy = this.cast.to.y - this.cast.from.y;
      this.castEffect
        .setPosition(this.cast.from.x, this.cast.from.y)
        .lineStyle(3, 0xd9aa68)
        .lineBetween(0, -35, dx * 0.35, dy * 0.35 - 43)
        .fillStyle(0xffe8a5, 1 - progress);
      for (let i = 0; i < 24; i++)
        this.castEffect.fillCircle(
          dx * Math.min(1, progress * 1.6) + (((i * 37) % 43) - 21) * progress,
          dy * Math.min(1, progress * 1.6) +
            ((progress * 95 + i * 17) % 52) -
            58,
          i % 3 === 0 ? 2.5 : 1.5,
        );
    }
  }

  private castTag(
    actorId: string,
    blockers: Parameters<typeof attemptHouseTag>[3],
  ) {
    const before = this.tagState;
    const after = attemptHouseTag(before, actorId, this.elapsed, blockers);
    if (after !== before) {
      const actor = before.participants.find(
        (participant) => participant.id === actorId,
      );
      const target = before.participants.find(
        (participant) => participant.id === after.fairyId,
      );
      if (actor && target)
        this.cast = {
          actorId,
          from: { ...actor.position },
          to: { ...target.position },
          started: this.elapsed,
        };
    }
    this.tagState = after;
  }

  private drawFog(force: boolean) {
    const camera = this.cameras.main;
    const viewX = Math.max(
      0,
      Math.min(houseGeometry.width - 864, camera.scrollX - 32),
    );
    const viewY = Math.max(
      0,
      Math.min(houseGeometry.height - 574, camera.scrollY - 32),
    );
    const stateKey = houseDoors
      .map((door) =>
        advanceDoor(this.states[door.id], this.elapsed).kind === "closed"
          ? "1"
          : "0",
      )
      .join("");
    const key = `${this.position.x},${this.position.y},${viewX},${viewY},${stateKey}`;
    if (
      !force &&
      (key === this.fogKey || performance.now() - this.fogUpdatedAt < 50)
    )
      return;
    const viewport = { x: viewX, y: viewY, width: 864, height: 574 };
    const blockers = clipHouseSightBlockers(
      houseActiveSightBlockers(
        this.staticSight,
        houseDoors,
        this.states,
        this.elapsed,
      ),
      viewport,
    );
    const polygon = visibilityPolygon(this.position, viewport, blockers);
    const source = this.fogSource;
    source.clearRect(0, 0, 864, 574);
    source.fillStyle = "rgba(32,21,45,0.64)";
    source.fillRect(0, 0, 864, 574);
    if (polygon.length) {
      source.save();
      source.globalCompositeOperation = "destination-out";
      source.beginPath();
      source.moveTo(polygon[0].x - viewX, polygon[0].y - viewY);
      for (const point of polygon.slice(1))
        source.lineTo(point.x - viewX, point.y - viewY);
      source.closePath();
      source.fillStyle = "#000";
      source.fill();
      source.restore();
    }
    const context = this.fogTexture.context;
    context.clearRect(0, 0, 864, 574);
    context.save();
    context.filter = "blur(6px)";
    context.drawImage(source.canvas, 0, 0);
    context.restore();
    this.fogTexture.refresh();
    this.fogImage.setPosition(viewX, viewY);
    this.fogKey = key;
    this.fogUpdatedAt = performance.now();
  }

  private drawDoors() {
    this.doors.clear();
    for (const door of houseDoors) {
      const fraction = doorOpenFraction(this.states[door.id], this.elapsed);
      const dx = door.end.x - door.start.x;
      const dy = door.end.y - door.start.y;
      this.doors
        .lineStyle(10, 0x593948, 0.9)
        .lineBetween(
          door.start.x,
          door.start.y,
          door.start.x + dx * (1 - fraction),
          door.start.y + dy * (1 - fraction),
        );
      this.doors.fillStyle(0xf5cb84).fillCircle(door.start.x, door.start.y, 7);
    }
    const nearby = nearbyHouseDoor(houseDoors, this.position, 60);
    const status = document.getElementById("house-door-status");
    if (status)
      status.textContent = nearby
        ? `Nearby door: ${nearby.id} — ${this.states[nearby.id].kind}. Press F.`
        : "Approach a doorway and press F.";
  }
}
