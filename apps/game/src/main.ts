import Phaser from "phaser";
import { drawBedroom, drawChild } from "./bedroom-art";
import { furniture, moveChild, spawnPoints } from "./bedroom";
import { optionBWalkFrame } from "./option-b-animation";
import { TagScene } from "./tag-scene";
import { HousePreviewScene } from "./house-preview-scene";

const gameContainer = document.getElementById("game");
const gameStatus = document.getElementById("game-status");
const magicDuration = 0.55;
const tagMode = new URLSearchParams(location.search).get("mode") === "tag";
const houseMode = new URLSearchParams(location.search).get("mode") === "house";
const useOptionB =
  new URLSearchParams(location.search).get("sprite") !== "original";

if (!gameContainer || !gameStatus) {
  throw new Error("Missing game container or startup status.");
}

class BedroomScene extends Phaser.Scene {
  private position = { ...spawnPoints.a };
  private child!: Phaser.GameObjects.Graphics;
  private previewSprite?: Phaser.GameObjects.Image;
  private magic!: Phaser.GameObjects.Graphics;
  private keys!: Phaser.Types.Input.Keyboard.CursorKeys;
  private wasd!: Record<
    "up" | "down" | "left" | "right",
    Phaser.Input.Keyboard.Key
  >;
  private facing = 1;
  private walkTime = 0;
  private magicTime = 0;

  constructor(private readonly status: HTMLElement) {
    super("bedroom");
  }

  preload() {
    this.load.image("moonlit-bedroom", "./art/moonlit-bedroom.jpg");
    for (const key of Object.keys(furniture)) {
      this.load.image(key, `./art/${key}.png`);
    }
    if (useOptionB) {
      this.load.image("option-b-idle", "./art/option-b-idle.png");
      this.load.spritesheet("option-b-walk", "./art/option-b-walk.png", {
        frameWidth: 543,
        frameHeight: 724,
      });
    }
  }

  create() {
    const keyboard = this.input.keyboard;
    if (!keyboard) throw new Error("Keyboard input is unavailable.");
    this.keys = keyboard.createCursorKeys();
    this.keys.space.on("down", () => {
      if (this.magicTime === 0) this.magicTime = magicDuration;
    });
    this.wasd = {
      up: keyboard.addKey("W"),
      down: keyboard.addKey("S"),
      left: keyboard.addKey("A"),
      right: keyboard.addKey("D"),
    };
    drawBedroom(this);
    this.child = this.add.graphics();
    if (useOptionB && this.textures.exists("option-b-idle")) {
      this.previewSprite = this.add
        .image(0, 0, "option-b-idle")
        .setOrigin(0.5, 1);
      this.previewSprite.setScale(84 / this.previewSprite.height);
      this.child.setVisible(false);
    }
    this.magic = this.add.graphics();
    this.drawPlayer(0, false);
    this.status.textContent = "Ready";
  }

  update(_time: number, delta: number) {
    const seconds = Math.min(delta / 1000, 0.05);
    const x =
      Number(this.keys.right.isDown || this.wasd.right.isDown) -
      Number(this.keys.left.isDown || this.wasd.left.isDown);
    const y =
      Number(this.keys.down.isDown || this.wasd.down.isDown) -
      Number(this.keys.up.isDown || this.wasd.up.isDown);
    const next = moveChild(this.position, { x, y }, seconds);
    const moving = next.x !== this.position.x || next.y !== this.position.y;
    this.position = next;
    if (x !== 0) this.facing = x;
    this.walkTime = moving ? this.walkTime + seconds : 0;
    this.drawPlayer(moving ? Math.sin(this.walkTime * 18) * 2 : 0, moving);

    this.magicTime = Math.max(0, this.magicTime - seconds);
    this.magic
      .clear()
      .setPosition(next.x, next.y)
      .setDepth(next.y + 0.25);
    if (this.magicTime === 0) return;

    const progress = 1 - this.magicTime / magicDuration;
    this.magic
      .lineStyle(3, 0xb8805c)
      .lineBetween(this.facing * 9, -24, this.facing * 22, -37);
    this.magic.fillStyle(0xffeba7).fillCircle(this.facing * 22, -37, 4);
    this.magic.fillStyle(0xffefb5, 1 - progress);
    for (let i = 0; i < 6; i++) {
      this.magic.fillCircle(
        this.facing * (25 + progress * (12 + i * 5)),
        -36 + (i - 2) * 4,
        2,
      );
    }
  }

  private drawPlayer(stride: number, moving: boolean) {
    if (this.previewSprite) {
      const frame = optionBWalkFrame(moving, this.walkTime);
      if (frame !== null && this.textures.exists("option-b-walk")) {
        this.previewSprite.setTexture("option-b-walk", frame);
        // The sheet has transparent padding below the shared foot baseline.
        this.previewSprite.setOrigin(0.5, 665 / 724).setScale(84 / 635);
      } else {
        this.previewSprite.setTexture("option-b-idle");
        this.previewSprite
          .setOrigin(0.5, 1)
          .setScale(84 / this.previewSprite.height);
      }
      this.previewSprite
        .setPosition(this.position.x, this.position.y)
        .setDepth(this.position.y)
        .setFlipX(this.facing < 0);
      return;
    }
    this.child
      .setPosition(this.position.x, this.position.y)
      .setDepth(this.position.y);
    drawChild(this.child, stride, this.facing);
  }
}

const tagControls = document.getElementById("tag-controls");
const playgroundControls = document.getElementById("playground-controls");
const houseControls = document.getElementById("house-controls");
if (tagControls && playgroundControls) {
  tagControls.hidden = !tagMode;
  playgroundControls.hidden = tagMode || houseMode;
}
if (houseControls) houseControls.hidden = !houseMode;
if (houseMode)
  gameContainer.setAttribute("aria-label", "House exploration preview");

new Phaser.Game({
  type: Phaser.CANVAS,
  parent: gameContainer,
  width: 800,
  height: 510,
  backgroundColor: "#262238",
  scene: houseMode
    ? new HousePreviewScene()
    : tagMode
      ? new TagScene()
      : new BedroomScene(gameStatus),
});
