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
  // Capture the running scene in the test browser only; production assets stay unchanged.
  await page.route(
    /\/src\/tag-scene\.ts(?:\?|$)|\/assets\/.*\.js(?:\?|$)/,
    async (route) => {
      const response = await route.fetch();
      const body = await response.text();
      const marker = "this.renderParticipants(0)";
      const replacement =
        "(globalThis.__tagTestScene=this,this.renderParticipants(0))";
      await route.fulfill({
        response,
        body: body.replace(marker, replacement),
      });
    },
  );
  await page.clock.install();
  await page.goto("/?mode=tag");
  await page.clock.runFor(100);
  await expect(page.locator("#game-status")).toHaveText("Ready");
  await expect
    .poll(() =>
      page.evaluate(() =>
        Boolean(
          (window as unknown as { __tagTestScene?: object }).__tagTestScene,
        ),
      ),
    )
    .toBe(true);
  const fixture = async (
    viewer: { x: number; y: number },
    actor: { x: number; y: number },
    target: { x: number; y: number },
    effect: boolean,
  ) => {
    await page.evaluate(
      ({ viewer, actor, target, effect }) => {
        const scene = (
          window as unknown as {
            __tagTestScene: {
              state: unknown;
              effectActor: string;
              effectEndsAt: number;
              sessionStartedAt: number;
              update: (time: number, delta: number) => void;
            };
          }
        ).__tagTestScene;
        const now = (performance.now() - scene.sessionStartedAt) / 1000;
        scene.state = {
          participants: [
            { id: "human", position: viewer },
            { id: "bot-1", position: actor },
            { id: "bot-2", position: target },
          ],
          fairyId: "bot-2",
          tagAvailableAt: now + 2,
        };
        scene.effectActor = "bot-1";
        scene.effectEndsAt = effect ? now + 0.55 : now;
        scene.update(0, 0);
      },
      { viewer, actor, target, effect },
    );
    await page.clock.runFor(50);
  };
  const count = () =>
    page.evaluate(
      () => (window as unknown as { __magicFills: number }).__magicFills,
    );
  const actorFrame = () =>
    page.evaluate(() => {
      const scene = (
        window as unknown as {
          __tagTestScene: {
            sprites: Map<string, { frame: { name: string | number } }>;
          };
        }
      ).__tagTestScene;
      return Number(scene.sprites.get("bot-1")?.frame.name);
    });
  const status = page.locator("#tag-status");
  const players = page.getByRole("list", { name: "Players" });
  const viewer = { x: 700, y: 240 };
  const hiddenActor = { x: 520, y: 240 };
  const hiddenTarget = { x: 500, y: 240 };
  const visibleActor = { x: 690, y: 200 };
  const visibleTarget = { x: 710, y: 200 };
  await fixture(viewer, visibleActor, visibleTarget, true);
  await expect(status).toHaveText("Fairy magic in motion");
  expect(await count()).toBeGreaterThan(0);
  expect(await actorFrame()).toBeGreaterThanOrEqual(16);
  await fixture(viewer, hiddenActor, hiddenTarget, true);
  const before = await count();
  await expect(status).toHaveText("The fairy is out of sight");
  await expect(players).not.toContainText("Fairy");
  await expect(players).not.toContainText("Resting");
  await page.clock.runFor(100);
  expect(await count()).toBe(before);
  // A visible actor must not leak an effect whose target remains hidden.
  await fixture(viewer, visibleActor, hiddenTarget, true);
  const beforePartial = await count();
  await expect(status).toHaveText("The fairy is out of sight");
  await page.clock.runFor(100);
  expect(await count()).toBe(beforePartial);
  expect(await actorFrame()).toBeLessThan(16);
  // The converse also remains concealed when the target is visible.
  await fixture(viewer, hiddenActor, visibleTarget, true);
  const beforeHiddenActor = await count();
  await page.clock.runFor(100);
  expect(await count()).toBe(beforeHiddenActor);
  await fixture(viewer, visibleActor, visibleTarget, true);
  const beforeRestore = await count();
  await expect(status).toHaveText("Fairy magic in motion");
  await page.clock.runFor(100);
  expect(await count()).toBeGreaterThan(beforeRestore);
});

test("occluded children disappear and reappear around the wardrobe", async ({
  page,
}) => {
  // Capture the running scene only in this test, without a production debug API.
  await page.route(
    /\/src\/tag-scene\.ts(?:\?|$)|\/assets\/.*\.js(?:\?|$)/,
    async (route) => {
      const response = await route.fetch();
      const body = await response.text();
      const marker = "this.renderParticipants(0)";
      const replacement =
        "(globalThis.__tagTestScene=this,this.renderParticipants(0))";
      await route.fulfill({
        response,
        body: body.replace(marker, replacement),
      });
    },
  );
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
        image.naturalWidth === 1024 &&
        image.naturalHeight === 384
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
  const positionActors = async (viewer: { x: number; y: number }) => {
    await page.evaluate((position) => {
      const scene = (
        window as unknown as {
          __tagTestScene: {
            state: {
              participants: Array<{
                id: string;
                position: { x: number; y: number };
              }>;
            };
            update: (time: number, delta: number) => void;
          };
        }
      ).__tagTestScene;
      const human = scene.state.participants.find((p) => p.id === "human");
      const flower = scene.state.participants.find((p) => p.id === "bot-3");
      if (!human || !flower) throw new Error("Missing test participants");
      human.position = position;
      flower.position = { x: 700, y: 240 };
      scene.update(0, 0);
    }, viewer);
    await page.clock.runFor(50);
  };
  const flower = await page.evaluate(async () => {
    const image = new Image();
    image.src = "/art/flower-new-sheet.png";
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
  await positionActors({ x: 700, y: 300 });
  const before = await draws();
  await page.clock.runFor(100);
  expect(await draws()).toBeGreaterThan(before);
  await positionActors({ x: 520, y: 240 });
  const hidden = await draws();
  await page.clock.runFor(100);
  expect(await draws()).toBe(hidden);
  await positionActors({ x: 700, y: 300 });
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
  for (const id of ["lavender", "rocket", "sunset", "flower", "teal"]) {
    assets.push(
      page.waitForResponse((response) =>
        response.url().endsWith(`/art/${id}-new-sheet.png`),
      ),
    );
  }
  for (const name of ["experimental-fairy-flight.png"]) {
    assets.push(
      page.waitForResponse((response) =>
        response.url().endsWith(`/art/${name}`),
      ),
    );
  }
  assets.push(
    page.waitForResponse((response) =>
      response.url().endsWith("/art/fairy-new-sheet.png"),
    ),
  );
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
  await expect(page.locator("#tag-status")).toHaveText("Fairy magic in motion");
  await expect(players).toContainText("You (Lavender) — Fairy");
  await page.clock.runFor(500);
  await expect(page.locator("#tag-status")).toContainText("bot-1 is resting");
  await page.clock.runFor(600);
  await expect(page.locator("#tag-status")).toContainText("bot-1 is resting");
  await page.clock.runFor(300);
  await expect(page.locator("#tag-status")).toHaveText("Fairy magic in motion");
  await expect(players).toContainText("You (Lavender) — Resting");
  await page.clock.runFor(1100);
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
