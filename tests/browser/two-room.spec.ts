import { expect, test } from "@playwright/test";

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
