import { expect, test } from "@playwright/test";

test("loads the default Option B sprite", async ({ page }) => {
  const sprite = page.waitForResponse((response) =>
    response.url().endsWith("/art/option-b-idle.png"),
  );
  const walk = page.waitForResponse((response) =>
    response.url().endsWith("/art/option-b-walk.png"),
  );
  await page.goto("/");
  expect((await sprite).ok()).toBe(true);
  expect((await walk).ok()).toBe(true);
  await expect(page.getByRole("status")).toHaveText("Ready");
  await expect(page.locator("#game canvas")).toBeVisible();
});

test("animates Option B while moving and restores idle on release", async ({
  page,
}) => {
  await page.addInitScript(() => {
    const original = CanvasRenderingContext2D.prototype.drawImage;
    CanvasRenderingContext2D.prototype.drawImage = function (
      ...args: Parameters<typeof original>
    ) {
      const image = args[0];
      if (
        image instanceof HTMLImageElement ||
        image instanceof HTMLCanvasElement ||
        image instanceof ImageBitmap
      ) {
        if (image.width === 84 && image.height === 198) {
          document.documentElement.dataset.optionBTexture = "idle";
        } else if (image.width === 2172 && image.height === 724) {
          document.documentElement.dataset.optionBTexture = "walk";
          const frames = document.documentElement.dataset.optionBFrames ?? "";
          const frame = String(args[1]);
          if (!frames.split(",").includes(frame)) {
            document.documentElement.dataset.optionBFrames = `${frames},${frame}`;
          }
        }
      }
      return Reflect.apply(original, this, args);
    };
  });
  await page.goto("/");
  await expect(page.getByRole("status")).toHaveText("Ready");
  const root = page.locator("html");
  await expect(root).toHaveAttribute("data-option-b-texture", "idle");
  await page.keyboard.down("ArrowRight");
  try {
    await expect(root).toHaveAttribute("data-option-b-texture", "walk");
    await expect
      .poll(
        async () =>
          (await root.getAttribute("data-option-b-frames"))
            ?.split(",")
            .filter(Boolean).length,
      )
      .toBeGreaterThan(1);
  } finally {
    await page.keyboard.up("ArrowRight");
  }
  await expect(root).toHaveAttribute("data-option-b-texture", "idle");
});

test("moves the child with the keyboard and stops at the bed", async ({
  page,
}) => {
  await page.goto("/?sprite=original");
  await expect(page.getByRole("status")).toHaveText("Ready");
  const canvas = page.locator("#game canvas");
  const footY = () =>
    canvas.evaluate((element) => {
      if (!(element instanceof HTMLCanvasElement))
        throw new Error("Expected game canvas");
      const context = element.getContext("2d");
      if (!context) throw new Error("Expected 2D game renderer");
      const { data } = context.getImageData(204, 280, 25, 160);
      let last = -1;
      for (let i = 0; i < data.length; i += 4) {
        if (data[i] === 255 && data[i + 1] === 207 && data[i + 2] === 98) {
          last = 280 + Math.floor(i / (4 * 25));
        }
      }
      return last;
    });

  await expect.poll(footY).toBeGreaterThan(410);
  await page.keyboard.down("ArrowUp");
  try {
    await expect.poll(footY).toBe(306);
    await page.evaluate(
      () =>
        new Promise<void>((resolve) => {
          requestAnimationFrame(() => requestAnimationFrame(() => resolve()));
        }),
    );
    expect(await footY()).toBe(306);
  } finally {
    await page.keyboard.up("ArrowUp");
  }
  await expect.poll(footY).toBe(306);

  await page.keyboard.down("s");
  try {
    await expect.poll(footY).toBeGreaterThan(325);
  } finally {
    await page.keyboard.up("s");
  }
});

test("Space briefly shows magic and then returns to normal", async ({
  page,
}) => {
  await page.goto("/");
  await expect(page.getByRole("status")).toHaveText("Ready");
  const canvas = page.locator("#game canvas");
  await canvas.evaluate((element) => {
    if (!(element instanceof HTMLCanvasElement))
      throw new Error("Expected game canvas");
    const context = element.getContext("2d");
    if (!context) throw new Error("Expected 2D game renderer");
    const magicVisible = () => {
      const { data } = context.getImageData(238, 382, 1, 1);
      return data[0] === 255 && data[1] === 235 && data[2] === 167;
    };
    if (magicVisible()) throw new Error("Magic appeared before Space");
    const observe = () => {
      if (magicVisible()) element.dataset.magicObservation = "visible";
      else if (element.dataset.magicObservation === "visible") {
        element.dataset.magicObservation = "finished";
        return;
      }
      requestAnimationFrame(observe);
    };
    requestAnimationFrame(observe);
  });
  await page.keyboard.press("Space");
  await expect(canvas).toHaveAttribute("data-magic-observation", "finished");
});
