import { expect, test } from "@playwright/test";

test("hides unseen fairy status and magic until it returns to view", async ({
  page,
}) => {
  await page.addInitScript(() => {
    const fill = CanvasRenderingContext2D.prototype.fill;
    Object.assign(window, { __magicFills: 0 });
    CanvasRenderingContext2D.prototype.fill = function (...args) {
      if (
        typeof this.fillStyle === "string" &&
        /(?:rgba?\(255,\s*232,\s*165|#ffe8a5)/i.test(this.fillStyle)
      ) {
        (window as unknown as { __magicFills: number }).__magicFills++;
      }
      return Reflect.apply(fill, this, args);
    };
  });
  await page.clock.install();
  await page.goto("/?mode=tag");
  await page.clock.runFor(100);
  await page.locator("#game canvas").click();
  await page.keyboard.down("ArrowLeft");
  await page.clock.runFor(500);
  await page.keyboard.up("ArrowLeft");
  await page.keyboard.down("ArrowUp");
  await page.clock.runFor(400);
  await page.keyboard.up("ArrowUp");
  await page.keyboard.press("Space");
  await page.clock.runFor(100);
  await expect(page.locator("#tag-status")).toHaveText("Fairy magic in motion");
  const magicFills = () =>
    page.evaluate(
      () => (window as unknown as { __magicFills: number }).__magicFills,
    );
  expect(await magicFills()).toBeGreaterThan(0);
  await page.keyboard.down("ArrowDown");
  await page.clock.runFor(450);
  await page.keyboard.up("ArrowDown");
  await page.keyboard.down("ArrowRight");
  await page.clock.runFor(5000);
  await page.keyboard.up("ArrowRight");
  await expect(page.locator("#tag-status")).toContainText("bot-2 is resting");
  await page.keyboard.down("ArrowUp");
  await page.clock.runFor(750);
  await page.keyboard.up("ArrowUp");
  const status = page.locator("#tag-status");
  const players = page.getByRole("list", { name: "Players" });
  let sawBot2Fairy = false;
  let hiddenMagicFills: number | undefined;
  let sawBot1Fairy = false;
  for (let i = 0; i < 200; i++) {
    await page.clock.runFor(50);
    const message = await status.innerText();
    if (hiddenMagicFills === undefined) {
      if (message === "bot-2 is the fairy") sawBot2Fairy = true;
      if (sawBot2Fairy && message === "The fairy is out of sight") {
        await expect(players).not.toContainText("Fairy");
        hiddenMagicFills = await magicFills();
      }
    } else {
      expect(await magicFills()).toBe(hiddenMagicFills);
      if (message === "bot-1 is the fairy") {
        sawBot1Fairy = true;
        break;
      }
      expect(message).toBe("The fairy is out of sight");
    }
  }
  expect(sawBot2Fairy).toBe(true);
  expect(hiddenMagicFills).toBeDefined();
  expect(sawBot1Fairy).toBe(true);
  await expect(players).toContainText("bot-1 (Rocket) — Fairy");
});

test("occluded children disappear and reappear around the wardrobe", async ({
  page,
}) => {
  await page.addInitScript(() => {
    const original = CanvasRenderingContext2D.prototype.drawImage;
    const counts: Record<string, number> = {};
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = 8;
    const sample = canvas.getContext("2d")!;
    const signature = (image: HTMLImageElement) => {
      sample.clearRect(0, 0, 8, 8);
      Reflect.apply(original, sample, [image, 0, 0, 8, 8]);
      return Array.from(sample.getImageData(0, 0, 8, 8).data).join(",");
    };
    Object.assign(window, {
      __spriteDrawCounts: counts,
      __spriteSignature: signature,
    });
    const signatures = new WeakMap<HTMLImageElement, string>();
    CanvasRenderingContext2D.prototype.drawImage = function (
      image,
      ...args: number[]
    ) {
      if (
        image instanceof HTMLImageElement &&
        image.naturalWidth === 2172 &&
        image.naturalHeight === 724
      ) {
        let key = signatures.get(image);
        if (!key) {
          key = signature(image);
          signatures.set(image, key);
        }
        counts[key] = (counts[key] ?? 0) + 1;
      }
      return Reflect.apply(original, this, [image, ...args]);
    };
  });
  await page.clock.install();
  await page.goto("/?mode=tag");
  await page.clock.runFor(100);
  await expect(page.locator("#game-status")).toHaveText("Ready");
  await page.getByLabel("Computer players").selectOption("3");
  await page.getByRole("button", { name: "Start / restart" }).click();
  await page.locator("#game canvas").click();
  await page.clock.runFor(100);
  const flower = await page.evaluate(async () => {
    const image = new Image();
    image.src = "/art/kid-flower.png";
    await image.decode();
    return (
      window as unknown as {
        __spriteSignature: (image: HTMLImageElement) => string;
      }
    ).__spriteSignature(image);
  });
  const draws = () =>
    page.evaluate(
      (key) =>
        (window as unknown as { __spriteDrawCounts: Record<string, number> })
          .__spriteDrawCounts[key] ?? 0,
      flower,
    );
  const before = await draws();
  await page.clock.runFor(100);
  expect(await draws()).toBeGreaterThan(before);
  await page.keyboard.down("ArrowRight");
  await page.clock.runFor(3300);
  await page.keyboard.up("ArrowRight");
  await page.keyboard.down("ArrowUp");
  await page.clock.runFor(1050);
  await page.keyboard.up("ArrowUp");
  const hidden = await draws();
  await page.clock.runFor(100);
  expect(await draws()).toBe(hidden);
  await page.keyboard.down("ArrowDown");
  await page.clock.runFor(1050);
  await page.keyboard.up("ArrowDown");
  const restored = await draws();
  await page.clock.runFor(100);
  expect(await draws()).toBeGreaterThan(restored);
});

test("starts and restarts local fairy tag with the selected bot count", async ({
  page,
}) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  const assets = ["lavender", "rocket", "sunset", "flower", "teal"].flatMap(
    (id) =>
      ["", "-sleep"].map((suffix) =>
        page.waitForResponse((response) =>
          response.url().endsWith(`/art/kid-${id}${suffix}.png`),
        ),
      ),
  );
  for (const name of ["experimental-fairy-flight.png"]) {
    assets.push(
      page.waitForResponse((response) =>
        response.url().endsWith(`/art/${name}`),
      ),
    );
  }
  await page.goto("/?mode=tag");
  expect((await Promise.all(assets)).every((response) => response.ok())).toBe(
    true,
  );
  await expect(page.locator("#game-status")).toHaveText("Ready");
  await expect(page.locator("#tag-status")).toContainText("You are the fairy");
  await expect(page.getByLabel("Computer players")).toHaveValue("2");
  await page.getByLabel("Your character").selectOption("teal");
  await expect(
    page.getByRole("list", { name: "Players" }).getByRole("listitem"),
  ).toHaveCount(3);
  await page.getByLabel("Computer players").selectOption("3");
  await page.getByRole("button", { name: "Start / restart" }).click();
  await expect(page.getByRole("list", { name: "Players" })).toContainText(
    "You (Teal glasses)",
  );
  await expect(page.locator("#tag-status")).toHaveText(
    "You are the fairy — Space to tag",
  );
  await expect(page.locator("#game canvas")).toBeVisible();
  await expect(
    page.getByRole("list", { name: "Players" }).getByRole("listitem"),
  ).toHaveCount(4);
  expect(errors).toEqual([]);
});

test("a tag makes a bot rest before it becomes fairy and restart restores the session", async ({
  page,
}) => {
  await page.clock.install();
  await page.goto("/?mode=tag");
  await page.clock.runFor(100);
  await expect(page.locator("#game-status")).toHaveText("Ready");
  await page.getByLabel("Computer players").selectOption("1");
  await page.getByRole("button", { name: "Start / restart" }).click();
  const players = page.getByRole("list", { name: "Players" });
  await expect(players).toContainText("You (Lavender) — Fairy");
  await page.locator("#game canvas").click();
  await expect(
    page.getByRole("button", { name: "Start / restart" }),
  ).not.toBeFocused();
  await page.keyboard.down("ArrowLeft");
  await page.clock.runFor(500);
  await page.keyboard.up("ArrowLeft");
  await page.keyboard.down("ArrowUp");
  await page.clock.runFor(400);
  await page.keyboard.up("ArrowUp");
  await page.keyboard.press("Space");
  await page.clock.runFor(100);
  await expect(page.locator("#tag-status")).toHaveText("Fairy magic in motion");
  await expect(players).toContainText("bot-1");
  await expect(players).toContainText("Resting");
  await page.clock.runFor(600);
  await expect(page.locator("#tag-status")).toContainText("bot-1 is resting");
  await page.clock.runFor(1100);
  await expect(page.locator("#tag-status")).toContainText("bot-1 is resting");
  await page.clock.runFor(300);
  await expect(page.locator("#tag-status")).toHaveText("Fairy magic in motion");
  await expect(players).toContainText("You (Lavender) — Resting");
  await page.clock.runFor(600);
  await expect(page.locator("#tag-status")).toContainText("You are resting");
  await page.getByRole("button", { name: "Start / restart" }).click();
  await expect(page.locator("#tag-status")).toHaveText(
    "You are the fairy — Space to tag",
  );
  await expect(players).toContainText("You (Lavender) — Fairy");
  await expect(players).not.toContainText("Resting");
});

test("setup controls work with keyboard while gameplay keys are inactive", async ({
  page,
}) => {
  await page.goto("/?mode=tag");
  await expect(page.locator("#game-status")).toHaveText("Ready");
  const character = page.getByLabel("Your character");
  await character.focus();
  await page.keyboard.press("ArrowDown");
  await expect(character).toHaveValue("rocket");
  const bots = page.getByLabel("Computer players");
  await bots.focus();
  await page.keyboard.press("ArrowDown");
  await expect(bots).toHaveValue("3");
  await page.getByRole("button", { name: "Start / restart" }).focus();
  await page.keyboard.press("Space");
  await expect(page.getByRole("list", { name: "Players" })).toContainText(
    "You (Rocket)",
  );
  await expect(
    page.getByRole("list", { name: "Players" }).getByRole("listitem"),
  ).toHaveCount(4);
});
