import { expect, test } from "@playwright/test";

test("F operates the nearby door and closed doors block passage", async ({
  page,
}) => {
  await page.route(
    /\/src\/tag-scene\.ts(?:\?|$)|\/assets\/.*\.js(?:\?|$)/,
    async (route) => {
      const response = await route.fetch();
      const body = await response.text();
      await route.fulfill({
        response,
        body: body.replace(
          "this.renderParticipants(0)",
          "(globalThis.__doorTestScene=this,this.renderParticipants(0))",
        ),
      });
    },
  );
  await page.clock.install();
  await page.goto("/?mode=tag");
  await page.clock.runFor(100);
  await expect(page.locator("#game-status")).toHaveText("Ready");
  await page.evaluate(() => {
    const scene = (
      window as unknown as {
        __doorTestScene: {
          state: {
            participants: Array<{
              id: string;
              position: { x: number; y: number };
            }>;
          };
        };
      }
    ).__doorTestScene;
    for (const participant of scene.state.participants)
      participant.position =
        participant.id === "human" ? { x: 720, y: 305 } : { x: 100, y: 400 };
  });
  await page.locator("#game canvas").click();
  const fogAtOtherSide = () =>
    page.evaluate(() => {
      const scene = (
        window as unknown as {
          __doorTestScene: {
            fogSource: CanvasRenderingContext2D;
            fogImage: { x: number };
          };
        }
      ).__doorTestScene;
      return scene.fogSource.getImageData(
        780 - scene.fogImage.x,
        305 - 138,
        1,
        1,
      ).data[3];
    });
  await page.clock.runFor(100);
  expect(await fogAtOtherSide()).toBe(0);
  await page.keyboard.press("f");
  await page.clock.runFor(100);
  await expect(page.locator("#door-status")).toHaveText("Door: closing");
  const doorDrawing = () =>
    page.evaluate(() =>
      (
        window as unknown as {
          __doorTestScene: { doorArt: { commandBuffer: number[] } };
        }
      ).__doorTestScene.doorArt.commandBuffer.slice(),
    );
  const startDrawing = await doorDrawing();
  await page.clock.runFor(400);
  expect(await doorDrawing()).not.toEqual(startDrawing);
  await page.keyboard.press("f");
  await page.clock.runFor(600);
  await expect(page.locator("#door-status")).toHaveText("Door: closed");
  expect(await fogAtOtherSide()).toBeGreaterThan(0);
  await page.keyboard.down("ArrowRight");
  await page.clock.runFor(500);
  await page.keyboard.up("ArrowRight");
  const position = () =>
    page.evaluate(
      () =>
        (
          window as unknown as {
            __doorTestScene: {
              state: {
                participants: Array<{ id: string; position: { x: number } }>;
              };
            };
          }
        ).__doorTestScene.state.participants.find((p) => p.id === "human")!
          .position.x,
    );
  expect(await position()).toBeLessThanOrEqual(741);
  await page.keyboard.press("f");
  await page.clock.runFor(50);
  await expect(page.locator("#door-status")).toHaveText("Door: opening");
  await page.clock.runFor(100);
  expect(await fogAtOtherSide()).toBe(0);
  await page.keyboard.down("ArrowRight");
  await page.clock.runFor(500);
  await page.keyboard.up("ArrowRight");
  expect(await position()).toBeGreaterThan(750);
  await page.clock.runFor(600);
  await expect(page.locator("#door-status")).toHaveText("Door: open");
  await page.evaluate(() => {
    const scene = (
      window as unknown as {
        __doorTestScene: {
          state: {
            participants: Array<{
              id: string;
              position: { x: number; y: number };
            }>;
          };
        };
      }
    ).__doorTestScene;
    scene.state.participants.find((p) => p.id === "human")!.position = {
      x: 750,
      y: 305,
    };
  });
  await page.clock.runFor(50);
  await page.keyboard.press("f");
  await page.clock.runFor(1100);
  await expect(page.locator("#door-status")).toHaveText("Door: closed");
  expect(await position()).toBeCloseTo(750.0001, 5);
  await page.keyboard.down("ArrowLeft");
  await page.clock.runFor(200);
  await page.keyboard.up("ArrowLeft");
  expect(await position()).toBeGreaterThan(750);
  await page.keyboard.down("ArrowRight");
  await page.clock.runFor(200);
  await page.keyboard.up("ArrowRight");
  expect(await position()).toBeGreaterThan(759);
  await page.evaluate(() => {
    const scene = (
      window as unknown as {
        __doorTestScene: {
          sessionStartedAt: number;
          state: {
            fairyId: string;
            participants: Array<{
              id: string;
              position: { x: number; y: number };
            }>;
          };
        };
      }
    ).__doorTestScene;
    scene.sessionStartedAt = performance.now() - 15000;
    scene.state.fairyId = "human";
    for (const p of scene.state.participants)
      p.position =
        p.id === "human"
          ? { x: 900, y: 400 }
          : p.id === "bot-1"
            ? { x: 725, y: 305 }
            : { x: 100, y: 400 };
  });
  await page.clock.runFor(100);
  await expect(page.locator("#door-status")).toHaveText("Door: opening");
  const setThreat = async (
    position: { x: number; y: number },
    resting: boolean,
  ) => {
    await page.evaluate(
      ({ position, resting }) => {
        const scene = (
          window as unknown as {
            __doorTestScene: {
              door: { kind: string };
              doorClosed: boolean;
              sessionStartedAt: number;
              effectActor: string;
              effectEndsAt: number;
              state: {
                tagAvailableAt: number;
                participants: Array<{
                  id: string;
                  position: { x: number; y: number };
                }>;
              };
            };
          }
        ).__doorTestScene;
        const now = (performance.now() - scene.sessionStartedAt) / 1000;
        scene.door = { kind: "open" };
        scene.doorClosed = false;
        scene.state.tagAvailableAt = resting ? now + 2 : 0;
        scene.effectActor = "bot-2";
        scene.effectEndsAt = resting ? now + 0.55 : 0;
        for (const p of scene.state.participants)
          p.position =
            p.id === "human"
              ? position
              : p.id === "bot-1"
                ? { x: 725, y: 305 }
                : { x: 100, y: 400 };
      },
      { position, resting },
    );
  };
  await setThreat({ x: 900, y: 400 }, true);
  await page.clock.runFor(100);
  await expect(page.locator("#door-status")).toHaveText("Door: open");
  await setThreat({ x: 1100, y: 220 }, false);
  await page.clock.runFor(100);
  await expect(page.locator("#door-status")).toHaveText("Door: open");
  await setThreat({ x: 900, y: 400 }, false);
  await page.clock.runFor(100);
  await expect(page.locator("#door-status")).toHaveText("Door: closing");
});

test("the camera follows the player through the doorway and stops at the world edge", async ({
  page,
}) => {
  test.setTimeout(60000);
  await page.addInitScript(() => {
    const original = CanvasRenderingContext2D.prototype.drawImage;
    Object.assign(window, { __lastBackgroundX: 0 });
    CanvasRenderingContext2D.prototype.drawImage = function (
      image,
      ...args: number[]
    ) {
      if (
        image instanceof HTMLImageElement &&
        image.naturalWidth === 1400 &&
        image.naturalHeight === 840
      ) {
        (window as unknown as { __lastBackgroundX: number }).__lastBackgroundX =
          this.getTransform().e;
      }
      return Reflect.apply(original, this, [image, ...args]);
    };
  });
  await page.clock.install();
  await page.goto("/?mode=tag");
  await page.clock.runFor(100);
  await expect(page.locator("#game-status")).toHaveText("Ready");
  await page.locator("#game canvas").click();
  const backgroundX = () =>
    page.evaluate(
      () =>
        (window as unknown as { __lastBackgroundX: number }).__lastBackgroundX,
    );
  await page.clock.runFor(100);
  const initial = await backgroundX();
  await page.keyboard.down("ArrowRight");
  await page.clock.runFor(1200);
  await page.keyboard.up("ArrowRight");
  await page.keyboard.down("ArrowUp");
  await page.clock.runFor(700);
  await page.keyboard.up("ArrowUp");
  await page.keyboard.down("ArrowRight");
  await page.clock.runFor(2700);
  expect(await backgroundX()).toBeLessThan(initial - 100);
  await page.clock.runFor(5000);
  await page.keyboard.up("ArrowRight");
  const edge = await backgroundX();
  expect(edge).toBeGreaterThanOrEqual(49);
  expect(edge).toBeLessThanOrEqual(52);
});
