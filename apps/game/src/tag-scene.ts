import Phaser from "phaser";
import { drawBedroom } from "./bedroom-art";
import { room } from "./bedroom";
import { visibilityPolygon } from "./visibility-polygon";
import { hasLineOfSight } from "./line-of-sight";
import {
  closedTagSightBlockers,
  secondRoomWardrobes,
  tagBounds,
  tagSightBlockers,
  tagWorld,
} from "./tag-world";
import {
  advanceDoor,
  doorAllowsPassage,
  doorOpenFraction,
  requestDoor,
  type DoorState,
} from "./door-transitions";
import { resolveDoorwayOccupant } from "./doorway-occupant";
import { childRadius } from "./bedroom";
import {
  magicVisible,
  participantRoleSuffix,
  participantVisible,
  tagStatus,
} from "./tag-visibility";
import { furniture, type Point } from "./bedroom";
import { nextBotWaypoint } from "./bot-navigation";
import { botGoal } from "./bot-awareness";
import { lieDownFrame } from "./lie-down-animation";
import { kidSheetFrame } from "./kid-sheet";
import { fairySheetFrame } from "./fairy-sheet";

import {
  characterAssignments,
  characters,
  sleepBoxes,
  type CharacterId,
} from "./characters";
import {
  attemptTag,
  botMayChase,
  isResting,
  moveParticipant,
  startTagSession,
  type TagState,
} from "./fairy-tag";

// Keep fog beyond the camera edges during the interval between visual updates.
const fogOverscan = 32;

export class TagScene extends Phaser.Scene {
  private state: TagState = startTagSession(2);
  private elapsed = 0;
  private sessionStartedAt = 0;
  private keys!: Phaser.Types.Input.Keyboard.CursorKeys;
  private wasd!: Record<
    "up" | "down" | "left" | "right",
    Phaser.Input.Keyboard.Key
  >;
  private readonly sprites = new Map<string, Phaser.GameObjects.Image>();
  private readonly labels = new Map<string, Phaser.GameObjects.Text>();
  private readonly previousPositions = new Map<string, Point>();
  private readonly walkTimes = new Map<string, number>();
  private readonly directions = new Map<string, number>();
  private readonly appearances = new Map<string, CharacterId>();
  private effect!: Phaser.GameObjects.Graphics;
  private fogTexture!: Phaser.Textures.CanvasTexture;
  private fogImage!: Phaser.GameObjects.Image;
  private fogSource!: CanvasRenderingContext2D;
  private fogOrigin?: Point;
  private fogUpdatedAt = -Infinity;
  private fogViewX?: number;
  private effectAt?: Point;
  private effectTarget?: Point;
  private effectActor?: string;
  private effectTime = 0;
  private effectEndsAt = 0;
  private status?: HTMLElement;
  private tagRequested = false;
  private doorRequested = false;
  private door: DoorState = { kind: "open" };
  private doorClosed = false;
  private doorArt!: Phaser.GameObjects.Graphics;
  private fpsFrames = 0;
  private fpsStartedAt = 0;
  private fpsDisplay?: HTMLElement;

  constructor() {
    super("tag");
  }

  preload() {
    this.load.image("moonlit-bedroom", "./art/moonlit-bedroom.jpg");
    this.load.spritesheet("fairy-new-sheet", "./art/fairy-new-sheet.png", {
      frameWidth: 128,
      frameHeight: 128,
    });
    for (const character of characters) {
      this.load.spritesheet(
        `${character.id}-new-sheet`,
        `./art/${character.id}-new-sheet.png`,
        {
          frameWidth: 128,
          frameHeight: 128,
        },
      );
    }
    for (const key of Object.keys(furniture))
      this.load.image(key, `./art/${key}.png`);
    this.load.image("tag-child", "./art/option-b-idle.png");
    this.load.image("tag-fairy", "./art/sleep-fairy.png");
    this.load.image("fairy-flight", "./art/experimental-fairy-flight.png");
    for (const character of characters) {
      this.load.image(`kid-${character.id}`, `./art/kid-${character.id}.png`);
      this.load.image(
        `kid-${character.id}-sleep`,
        `./art/kid-${character.id}-sleep.png`,
      );
    }
  }

  create() {
    const keyboard = this.input.keyboard;
    if (!keyboard) throw new Error("Keyboard input is unavailable.");
    this.keys = keyboard.createCursorKeys();
    this.wasd = {
      up: keyboard.addKey("W"),
      down: keyboard.addKey("S"),
      left: keyboard.addKey("A"),
      right: keyboard.addKey("D"),
    };
    const controls = document.getElementById("tag-controls");
    if (!controls) throw new Error("Missing tag controls.");
    const focusControls = () => {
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
    controls.addEventListener("focusin", focusControls);
    controls.addEventListener("focusout", leaveControls);
    const requestTag = (event: KeyboardEvent) => {
      if (!event.repeat && !controls.contains(document.activeElement)) {
        this.tagRequested = true;
      }
    };
    keyboard.on("keydown-SPACE", requestTag);
    const requestDoorKey = (event: KeyboardEvent) => {
      if (!event.repeat && !controls.contains(document.activeElement))
        this.doorRequested = true;
    };
    keyboard.on("keydown-F", requestDoorKey);
    const focusGame = () => {
      if (
        document.activeElement instanceof HTMLElement &&
        controls.contains(document.activeElement)
      ) {
        document.activeElement.blur();
      }
    };
    this.input.on("pointerdown", focusGame);
    this.events.once("shutdown", () => {
      controls.removeEventListener("focusin", focusControls);
      controls.removeEventListener("focusout", leaveControls);
      keyboard.off("keydown-SPACE", requestTag);
      keyboard.off("keydown-F", requestDoorKey);
      this.input.off("pointerdown", focusGame);
      keyboard.enableGlobalCapture();
    });
    drawBedroom(this, true);
    const secondX = room.x + room.width;
    const height = room.height / 0.73;
    this.add
      .image(secondX, room.y + room.height - height, "moonlit-bedroom")
      .setOrigin(0)
      .setDisplaySize(room.width, height)
      .setDepth(-1);
    this.add
      .graphics()
      .lineStyle(3, 0x46334c)
      .lineBetween(secondX, room.y, secondX + room.width, room.y)
      .lineBetween(
        secondX,
        room.y + room.height,
        secondX + room.width,
        room.y + room.height,
      )
      .lineBetween(
        secondX + room.width,
        room.y,
        secondX + room.width,
        room.y + room.height,
      );
    for (const wardrobe of secondRoomWardrobes) {
      const front = wardrobe.y + wardrobe.height;
      const prop = this.add
        .image(wardrobe.x, front, "wardrobe")
        .setOrigin(0, 1);
      prop.setScale(wardrobe.width / prop.width).setDepth(front);
    }
    this.doorArt = this.add.graphics().setDepth(350);
    this.cameras.main.setBounds(0, 0, 1500, 510);
    const addFrames = (
      key: string,
      boxes: readonly (readonly [number, number, number, number])[],
    ) => {
      const texture = this.textures.get(key);
      for (const [index, [left, top, right, bottom]] of boxes.entries()) {
        texture.add(
          index,
          0,
          Math.max(0, left - 3),
          Math.max(0, top - 3),
          right - left + 7,
          bottom - top + 7,
        );
      }
    };
    addFrames("fairy-flight", [
      [96, 18, 484, 640],
      [610, 32, 1034, 658],
      [1156, 40, 1582, 674],
      [1723, 46, 2133, 666],
    ]);
    for (const character of characters) {
      const texture = this.textures.get(`kid-${character.id}`);
      // Only the first three poses are used here; sleep has its own sheet.
      for (const [index, box] of character.boxes.slice(0, 3).entries()) {
        const [left, top, right, bottom] = box;
        const start = Math.max(0, left - 2);
        const end = Math.min(2172, right + 3);
        texture.add(
          index,
          0,
          start,
          Math.max(0, top - 3),
          end - start,
          Math.min(724, bottom + 4) - Math.max(0, top - 3),
        );
      }
      const sleepTexture = this.textures.get(`kid-${character.id}-sleep`);
      for (const [index, [left, top, right, bottom]] of sleepBoxes[
        character.id
      ].entries()) {
        sleepTexture.add(
          index,
          0,
          Math.max(0, left - 3),
          Math.max(0, top - 3),
          Math.min(2172, right + 4) - Math.max(0, left - 3),
          Math.min(724, bottom + 4) - Math.max(0, top - 3),
        );
      }
    }
    this.effect = this.add.graphics();
    const fogSource = document.createElement("canvas");
    fogSource.width = Math.min(
      tagBounds.width,
      Math.ceil(this.cameras.main.width + 2 * fogOverscan),
    );
    fogSource.height = tagBounds.height;
    const fogContext = fogSource.getContext("2d");
    if (!fogContext) throw new Error("Canvas is unavailable for fog.");
    this.fogSource = fogContext;
    const fogTexture = this.textures.createCanvas(
      "tag-fog",
      fogSource.width,
      tagBounds.height,
    );
    if (!fogTexture) throw new Error("Unable to create fog texture.");
    this.fogTexture = fogTexture;
    this.fogImage = this.add
      .image(tagBounds.x, tagBounds.y, "tag-fog")
      .setOrigin(0)
      .setDepth(10000);
    this.events.once("shutdown", () => this.textures.remove("tag-fog"));
    const select = document.getElementById("bot-count");
    const restart = document.getElementById("restart-tag");
    const character = document.getElementById("character");
    this.status = document.getElementById("tag-status") ?? undefined;
    this.fpsDisplay = document.getElementById("tag-fps") ?? undefined;
    this.fpsFrames = 0;
    this.fpsStartedAt = performance.now();
    if (
      !(select instanceof HTMLSelectElement) ||
      !(restart instanceof HTMLButtonElement) ||
      !(character instanceof HTMLSelectElement)
    )
      throw new Error("Missing tag controls.");
    const reset = () => {
      const chosen = characters.find((option) => option.id === character.value);
      if (!chosen) throw new Error("Unknown character.");
      this.resetSession(Number(select.value), chosen.id);
    };
    restart.addEventListener("click", reset);
    this.events.once("shutdown", () =>
      restart.removeEventListener("click", reset),
    );
    reset();
    const startup = document.getElementById("game-status");
    if (startup) startup.textContent = "Ready";
  }

  private resetSession(count: number, selected: CharacterId) {
    this.state = startTagSession(count);
    this.elapsed = 0;
    this.sessionStartedAt = performance.now();
    this.effectTime = 0;
    this.effectEndsAt = 0;
    this.tagRequested = false;
    this.doorRequested = false;
    this.door = { kind: "open" };
    this.doorClosed = false;
    this.effect.clear();
    this.fogOrigin = undefined;
    this.fogViewX = undefined;
    this.fogUpdatedAt = -Infinity;
    for (const sprite of this.sprites.values()) sprite.destroy();
    for (const label of this.labels.values()) label.destroy();
    this.sprites.clear();
    this.labels.clear();
    this.previousPositions.clear();
    this.walkTimes.clear();
    this.directions.clear();
    this.appearances.clear();
    const assigned = characterAssignments(selected, count);
    for (const [index, participant] of this.state.participants.entries()) {
      this.appearances.set(participant.id, assigned[index]);
      this.sprites.set(
        participant.id,
        this.add.image(0, 0, "tag-child").setOrigin(0.5, 1),
      );
      this.labels.set(
        participant.id,
        this.add
          .text(0, 0, "", {
            fontFamily: "sans-serif",
            fontSize: "12px",
            color: "#ffffff",
            backgroundColor: "#292035",
            padding: { x: 3, y: 1 },
          })
          .setOrigin(0.5, 1),
      );
    }
    const player = this.sprites.get("human");
    if (player) this.cameras.main.startFollow(player);
    this.renderParticipants(0);
  }

  private tag(id: string) {
    const before = this.state;
    const actor = before.participants.find(
      (participant) => participant.id === id,
    );
    this.state = attemptTag(before, id, this.elapsed, this.doorClosed);
    if (this.state !== before && actor) {
      this.effectAt = { ...actor.position };
      this.effectTarget = before.participants.find(
        (p) => p.id === this.state.fairyId,
      )?.position;
      this.effectActor = id;
      this.effectTime = 0.55;
      this.effectEndsAt = this.elapsed + 0.55;
    }
  }

  private nearDoor(position: Point): boolean {
    const door = tagWorld.doorways[0];
    const nearestY = Math.max(door.start.y, Math.min(door.end.y, position.y));
    return Math.hypot(position.x - door.start.x, position.y - nearestY) <= 60;
  }

  private syncDoor(): void {
    this.door = advanceDoor(this.door, this.elapsed);
    const closed = !doorAllowsPassage(this.door, this.elapsed);
    if (closed === this.doorClosed) return;
    this.doorClosed = closed;
    this.fogOrigin = undefined;
    if (!closed) return;
    const door = tagWorld.doorways[0];
    this.state = {
      ...this.state,
      participants: this.state.participants.map((participant) => {
        const p = participant.position;
        if (
          Math.abs(p.x - door.start.x) >= childRadius ||
          p.y <= door.start.y - childRadius ||
          p.y >= door.end.y + childRadius
        )
          return participant;
        return {
          ...participant,
          position: resolveDoorwayOccupant(tagWorld, door.id, p).position,
        };
      }),
    };
  }

  private toggleDoor(): void {
    const target = this.door.kind === "open" ? "closed" : "open";
    this.door = requestDoor(this.door, target, this.elapsed);
    this.syncDoor();
  }

  update(_time: number, delta: number) {
    const now = performance.now();
    this.fpsFrames++;
    const fpsElapsed = now - this.fpsStartedAt;
    if (fpsElapsed >= 1000) {
      if (this.fpsDisplay)
        this.fpsDisplay.textContent = `FPS: ${Math.round((this.fpsFrames * 1000) / fpsElapsed)}`;
      this.fpsFrames = 0;
      this.fpsStartedAt = now;
    }
    const seconds = Math.min(delta / 1000, 0.05);
    // Timers use monotonic elapsed time even when movement is capped after a slow frame.
    this.elapsed = (now - this.sessionStartedAt) / 1000;
    this.syncDoor();
    const controlsFocused = document
      .getElementById("tag-controls")
      ?.contains(document.activeElement);
    const x = controlsFocused
      ? 0
      : Number(this.keys.right.isDown || this.wasd.right.isDown) -
        Number(this.keys.left.isDown || this.wasd.left.isDown);
    const y = controlsFocused
      ? 0
      : Number(this.keys.down.isDown || this.wasd.down.isDown) -
        Number(this.keys.up.isDown || this.wasd.up.isDown);
    const humanPosition = this.state.participants.find(
      (p) => p.id === "human",
    )?.position;
    if (
      this.doorRequested &&
      !controlsFocused &&
      humanPosition &&
      !isResting(this.state, "human", this.elapsed) &&
      this.nearDoor(humanPosition)
    )
      this.toggleDoor();
    this.doorRequested = false;
    this.doorArt.clear();
    const door = tagWorld.doorways[0];
    const openness = doorOpenFraction(this.door, this.elapsed);
    const angle = (openness * Math.PI) / 2;
    const doorLength = door.end.y - door.start.y;
    this.doorArt.lineStyle(9, 0x68445e, 1);
    this.doorArt.lineBetween(
      door.start.x,
      door.start.y,
      door.start.x + Math.sin(angle) * doorLength,
      door.start.y + Math.cos(angle) * doorLength,
    );
    this.doorArt
      .fillStyle(0xdbc29a, 1)
      .fillCircle(door.start.x, door.start.y, 4);
    const doorStatus = document.getElementById("door-status");
    const doorText = `Door: ${this.door.kind}`;
    if (doorStatus && doorStatus.textContent !== doorText)
      doorStatus.textContent = doorText;
    if (!isResting(this.state, "human", this.elapsed)) {
      this.state = moveParticipant(
        this.state,
        "human",
        { x, y },
        seconds,
        this.elapsed,
        this.doorClosed,
      );
    }
    if (this.tagRequested && !controlsFocused) this.tag("human");
    this.tagRequested = false;
    const bots = this.state.participants.filter(
      (participant) => participant.id !== "human",
    );
    for (const bot of bots) {
      const isFairy = this.state.fairyId === bot.id;
      if (isFairy && !botMayChase(this.state, bot.id, this.elapsed)) continue;
      let goal = botGoal(this.state, bot, this.elapsed, this.doorClosed);
      const wall = tagWorld.doorways[0].start.x;
      // The new fairy is not visibly identifiable while still resting.
      const fairyPosition = isResting(
        this.state,
        this.state.fairyId,
        this.elapsed,
      )
        ? undefined
        : this.state.participants.find((p) => p.id === this.state.fairyId)
            ?.position;
      if (
        !isFairy &&
        this.door.kind === "open" &&
        fairyPosition &&
        this.nearDoor(bot.position) &&
        (bot.position.x - wall) * (fairyPosition.x - wall) < 0 &&
        hasLineOfSight(bot.position, fairyPosition, tagSightBlockers)
      )
        this.toggleDoor();
      if (this.doorClosed && (bot.position.x - wall) * (goal.x - wall) < 0) {
        if (this.nearDoor(bot.position)) this.toggleDoor();
        else goal = { x: wall + (bot.position.x < wall ? -25 : 25), y: 305 };
      }
      const waypoint = nextBotWaypoint(bot.position, goal, this.doorClosed);
      if (waypoint) {
        const dx = waypoint.x - bot.position.x;
        const dy = waypoint.y - bot.position.y;
        const distance = Math.hypot(dx, dy);
        if (distance > 0.1)
          this.state = moveParticipant(
            this.state,
            bot.id,
            { x: dx / distance, y: dy / distance },
            Math.min(seconds, distance / 165),
            this.elapsed,
            this.doorClosed,
          );
      }
      if (isFairy) this.tag(bot.id);
    }
    this.effectTime = Math.max(0, this.effectEndsAt - this.elapsed);
    this.effect.clear();
    if (
      this.effectTime > 0 ||
      (this.effectEndsAt > 0 && this.elapsed < this.effectEndsAt + 0.45)
    ) {
      this.effectAt = this.state.participants.find(
        (p) => p.id === this.effectActor,
      )?.position;
      this.effectTarget = this.state.participants.find(
        (p) => p.id === this.state.fairyId,
      )?.position;
    }
    const human = this.state.participants.find((p) => p.id === "human");
    if (
      this.effectTime &&
      this.effectAt &&
      this.effectTarget &&
      human &&
      magicVisible(
        human.position,
        this.effectAt,
        this.effectTarget,
        this.doorClosed,
      )
    ) {
      this.effect
        .setPosition(this.effectAt.x, this.effectAt.y)
        .setDepth(this.effectAt.y + 1)
        .fillStyle(0xffe8a5, this.effectTime / 0.55);
      const dx = this.effectTarget.x - this.effectAt.x;
      const dy = this.effectTarget.y - this.effectAt.y;
      const progress = 1 - this.effectTime / 0.55;
      this.effect
        .lineStyle(3, 0xd9aa68)
        .lineBetween(0, -35, dx * 0.35, dy * 0.35 - 43);
      for (let i = 0; i < 24; i++) {
        const fraction = Math.min(1, progress * 1.6);
        const spread = ((i * 37) % 43) - 21;
        const fall = ((progress * 95 + i * 17) % 52) - 58;
        this.effect.fillCircle(
          dx * fraction + spread * progress,
          dy * fraction + fall,
          i % 3 === 0 ? 2.5 : 1.5,
        );
      }
    }
    this.renderParticipants(seconds);
  }

  private renderParticipants(seconds: number) {
    const viewer = this.state.participants.find((p) => p.id === "human");
    if (!viewer) return;
    const castInProgress =
      this.effectEndsAt > 0 && this.elapsed < this.effectEndsAt + 0.45;
    const viewX = Math.max(
      tagBounds.x,
      Math.min(
        tagBounds.x + tagBounds.width - this.fogSource.canvas.width,
        this.cameras.main.scrollX - fogOverscan,
      ),
    );
    const fogMoved =
      !this.fogOrigin ||
      this.fogOrigin.x !== viewer.position.x ||
      this.fogOrigin.y !== viewer.position.y ||
      this.fogViewX !== viewX;
    // Fog is visual only; exact actor visibility and tags still update each frame.
    if (fogMoved && performance.now() - this.fogUpdatedAt >= 50) {
      const viewport = {
        x: viewX,
        y: tagBounds.y,
        width: this.fogSource.canvas.width,
        height: tagBounds.height,
      };
      const polygon = visibilityPolygon(
        viewer.position,
        viewport,
        this.doorClosed ? closedTagSightBlockers : tagSightBlockers,
      );
      this.fogImage.setPosition(viewX, tagBounds.y);
      this.fogSource.clearRect(0, 0, viewport.width, viewport.height);
      this.fogSource.fillStyle = "rgba(32, 21, 45, 0.64)";
      this.fogSource.fillRect(0, 0, viewport.width, viewport.height);
      if (polygon.length) {
        this.fogSource.save();
        this.fogSource.globalCompositeOperation = "destination-out";
        this.fogSource.beginPath();
        this.fogSource.moveTo(polygon[0].x - viewX, polygon[0].y - tagBounds.y);
        for (const point of polygon.slice(1))
          this.fogSource.lineTo(point.x - viewX, point.y - tagBounds.y);
        this.fogSource.closePath();
        this.fogSource.fillStyle = "#000";
        this.fogSource.fill();
        this.fogSource.restore();
      }
      const context = this.fogTexture.context;
      context.clearRect(0, 0, viewport.width, viewport.height);
      context.save();
      context.filter = "blur(6px)";
      context.drawImage(this.fogSource.canvas, 0, 0);
      context.restore();
      this.fogTexture.refresh();
      this.fogOrigin = { ...viewer.position };
      this.fogViewX = viewX;
      this.fogUpdatedAt = performance.now();
    }
    for (const participant of this.state.participants) {
      // Keep the actor in fairy form while the wand-and-dust action is visible.
      const resting = isResting(this.state, participant.id, this.elapsed);
      const restProgress = 2 - (this.state.tagAvailableAt - this.elapsed);
      const castElapsed = this.elapsed - (this.effectEndsAt - 0.55);
      const casting =
        this.effectEndsAt > 0 &&
        participant.id === this.effectActor &&
        castElapsed >= 0 &&
        castElapsed < 1;
      const visibleCast =
        casting &&
        magicVisible(
          viewer.position,
          this.effectAt,
          this.effectTarget,
          this.doorClosed,
        );
      const fairy =
        participant.id ===
        (casting ? this.effectActor : resting ? undefined : this.state.fairyId);
      const sprite = this.sprites.get(participant.id);
      const label = this.labels.get(participant.id);
      if (!sprite || !label) continue;
      const visible = participantVisible(viewer, participant, this.doorClosed);
      sprite.setVisible(visible);
      label.setVisible(visible);
      const previous = this.previousPositions.get(participant.id);
      const dx = previous ? participant.position.x - previous.x : 0;
      const moving =
        !!previous && (dx !== 0 || participant.position.y !== previous.y);
      const walkTime = moving
        ? (this.walkTimes.get(participant.id) ?? 0) + seconds
        : 0;
      this.walkTimes.set(participant.id, walkTime);
      this.previousPositions.set(participant.id, { ...participant.position });
      if (dx !== 0) this.directions.set(participant.id, Math.sign(dx));
      const appearance = characters.find(
        (item) => item.id === this.appearances.get(participant.id),
      );
      if (!appearance) continue;
      const flip = (this.directions.get(participant.id) ?? 1) < 0;
      if (resting && restProgress >= 1.75) {
        sprite.setTexture("fairy-new-sheet", 0).setOrigin(0.5, 108 / 128);
        const scale = 84 / 95;
        const rise = Math.min(1, Math.max(0, (restProgress - 1.75) / 0.25));
        sprite.setScale(scale, scale * (0.35 + 0.65 * rise)).setAngle(0);
      } else if (!fairy) {
        const state = resting ? "sleep" : moving ? "run" : "idle";
        const animationTime = resting
          ? restProgress
          : moving
            ? walkTime
            : this.elapsed;
        sprite
          .setTexture(
            `${appearance.id}-new-sheet`,
            kidSheetFrame(state, animationTime),
          )
          .setOrigin(0.5, 120 / 128)
          .setScale(84 / 113)
          .setAngle(0);
      } else if (resting) {
        const [, sleepTop, , sleepBottom] = sleepBoxes[appearance.id][0];
        sprite
          .setTexture(`kid-${appearance.id}-sleep`, lieDownFrame(restProgress))
          .setOrigin(0.5, 1)
          .setScale(84 / (sleepBottom - sleepTop + 7))
          .setAngle(0);
      } else {
        sprite
          .setTexture(
            "fairy-new-sheet",
            fairySheetFrame(
              visibleCast ? "cast" : moving ? "fly" : "idle",
              visibleCast ? castElapsed : moving ? walkTime : this.elapsed,
            ),
          )
          .setOrigin(0.5, 108 / 128)
          .setScale(84 / 95)
          .setAngle(0);
      }
      sprite
        .setFlipX(flip)
        .setPosition(
          participant.position.x,
          participant.position.y -
            (fairy && moving ? Math.abs(Math.sin(walkTime * 9)) * 2 : 0),
        )
        .setDepth(participant.position.y);
      label
        .setText(
          `${participant.id === "human" ? "You" : participant.id} ${fairy ? "· Fairy" : ""}`,
        )
        .setPosition(participant.position.x, participant.position.y - 87)
        .setDepth(participant.position.y + 1);
    }
    if (this.status) {
      const message = tagStatus(
        this.state,
        viewer,
        this.elapsed,
        castInProgress &&
          magicVisible(
            viewer.position,
            this.effectAt,
            this.effectTarget,
            this.doorClosed,
          ),
        this.doorClosed,
      );
      if (this.status.textContent !== message)
        this.status.textContent = message;
    }
    const list = document.getElementById("tag-players");
    if (list) {
      const names = this.state.participants.map((p) => {
        const appearance = characters.find(
          (c) => c.id === this.appearances.get(p.id),
        );
        return `${p.id === "human" ? "You" : p.id} (${appearance?.label ?? "Child"})${participantRoleSuffix(this.state, viewer, p, this.elapsed, castInProgress ? this.effectActor : undefined, this.doorClosed)}`;
      });
      if (
        Array.from(list.children, (child) => child.textContent).join("|") !==
        names.join("|")
      ) {
        list.replaceChildren(
          ...names.map((name) => {
            const item = document.createElement("li");
            item.textContent = name;
            return item;
          }),
        );
      }
    }
  }
}
