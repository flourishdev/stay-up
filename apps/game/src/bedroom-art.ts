import type Phaser from "phaser";
import { furniture, room } from "./bedroom";

const ink = 0x46334c;

export function drawBedroom(scene: Phaser.Scene, doorway = false): void {
  const frame = scene.add.graphics().setDepth(-2);
  frame.fillStyle(0x535170).fillRoundedRect(37, 5, 726, 475, 14);
  frame.fillStyle(0xb9826a).fillRect(room.x, room.y, room.width, room.height);
  if (scene.textures.exists("moonlit-bedroom")) {
    // The painted wall meets the walkable floor at 27% of the image height.
    const height = room.height / 0.73;
    scene.add
      .image(room.x, room.y + room.height - height, "moonlit-bedroom")
      .setOrigin(0)
      .setDisplaySize(room.width, height)
      .setDepth(-1);
  }

  const background = scene.add.graphics();
  background.lineStyle(3, ink);
  if (doorway) {
    background.lineBetween(room.x, room.y, room.x + room.width, room.y);
    background.lineBetween(
      room.x,
      room.y + room.height,
      room.x + room.width,
      room.y + room.height,
    );
    background.lineBetween(room.x, room.y, room.x, room.y + room.height);
    background.lineBetween(
      room.x + room.width,
      room.y,
      room.x + room.width,
      265,
    );
    background.lineBetween(
      room.x + room.width,
      345,
      room.x + room.width,
      room.y + room.height,
    );
  } else background.strokeRect(room.x, room.y, room.width, room.height);

  background.fillStyle(0x87638c).fillRoundedRect(314, 313, 228, 86, 28);
  background.fillStyle(0xa97f9e).fillRoundedRect(321, 319, 214, 73, 24);
  background.lineStyle(2, 0xd6a4ac).strokeRoundedRect(329, 326, 198, 59, 19);
  for (const x of [358, 402, 446, 490]) {
    background.fillStyle(0xdab0b5).fillCircle(x, 355, 3);
  }

  for (const [key, footprint] of Object.entries(furniture)) {
    const front = footprint.y + footprint.height;
    const shadow = scene.add.graphics().setDepth(front);
    shadow
      .fillStyle(ink, 0.25)
      .fillRoundedRect(
        footprint.x + 2,
        footprint.y + 5,
        footprint.width,
        footprint.height,
        9,
      );

    if (scene.textures.exists(key)) {
      // Anchor the painted prop at the front edge of its unchanged footprint.
      const prop = scene.add.image(footprint.x, front, key).setOrigin(0, 1);
      prop.setScale(footprint.width / prop.width).setDepth(front);
    } else {
      shadow
        .fillStyle(ink)
        .fillRoundedRect(
          footprint.x,
          footprint.y,
          footprint.width,
          footprint.height,
          9,
        );
    }
  }
}

export function drawChild(
  art: Phaser.GameObjects.Graphics,
  stride: number,
  facing: number,
): void {
  art.clear();
  art.fillStyle(ink, 0.3).fillEllipse(0, 0, 31, 12);
  art.fillStyle(ink).fillRoundedRect(-13, -33, 26, 26, 8);
  art.fillStyle(0x28807f).fillRoundedRect(-11, -31, 22, 23, 7);
  art.fillStyle(0x246867).fillRoundedRect(-9, -19, 8, 15 + stride, 4);
  art.fillRoundedRect(1, -19, 8, 15 - stride, 4);
  art.fillStyle(0xffcf62).fillEllipse(-6, -4 + stride, 11, 6);
  art.fillEllipse(6, -4 - stride, 11, 6);
  art.lineStyle(1, 0x8ec2ab).lineBetween(0, -30, 0, -18);
  art.fillStyle(0xbc7e67).fillCircle(-10, -36, 3).fillCircle(10, -36, 3);
  art.fillStyle(ink).fillEllipse(0, -41, 23, 25);
  art.fillStyle(0xd89879).fillEllipse(facing * 2, -37, 18, 18);
  art.fillStyle(0x553744).fillEllipse(-1, -45, 21, 12);
  art.fillCircle(-7, -42, 4);
  art.fillStyle(ink).fillCircle(-3 + facing * 3, -37, 1.2);
  art.fillCircle(3 + facing * 3, -37, 1.2);
  art
    .lineStyle(1, 0x8c514e)
    .lineBetween(-1 + facing * 2, -32, 2 + facing * 2, -32);
}
