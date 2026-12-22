import { expect, test } from "@playwright/test";

test("house exploration moves and operates a nearby door", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.route(
    /\/src\/house-preview-scene\.ts(?:\?|$)|\/assets\/.*\.js(?:\?|$)/,
    async (route) => {
      const response = await route.fetch();
      const body = await response.text();
      await route.fulfill({
        response,
        body: body.replace(
          "this.drawDoors()",
          "(globalThis.__houseTestScene=this,this.drawDoors())",
        ),
      });
    },
  );
  await page.clock.install();
  await page.goto("/?mode=house");
  await page.clock.runFor(300);
  await expect(page.locator("#game-status")).toHaveText("House exploration");
  await expect(page.locator("#house-controls")).toBeVisible();
  await expect(page.locator("#tag-controls")).toBeHidden();
  const scene = () =>
    (
      window as unknown as {
        __houseTestScene: {
          position: { x: number; y: number };
          states: Record<string, { kind: string }>;
        };
      }
    ).__houseTestScene;
  await page.evaluate(() => {
    (
      window as unknown as {
        __houseTestScene: { position: { x: number; y: number } };
      }
    ).__houseTestScene.position = { x: 2425, y: 1800 };
  });
  await page.clock.runFor(100);
  await expect(page.locator("#house-door-status")).toContainText("space");
  await page.keyboard.press("f");
  await page.clock.runFor(1100);
  await expect(page.locator("#house-door-status")).toContainText("closed");
  const fogAt = () =>
    page.evaluate(() => {
      const current = (
        window as unknown as {
          __houseTestScene: {
            fogSource: CanvasRenderingContext2D;
            fogImage: { x: number; y: number };
          };
        }
      ).__houseTestScene;
      return current.fogSource.getImageData(
        2490 - current.fogImage.x,
        1800 - current.fogImage.y,
        1,
        1,
      ).data[3];
    });
  expect(await fogAt()).toBeGreaterThan(0);
  await page.keyboard.down("ArrowRight");
  await page.clock.runFor(500);
  await page.keyboard.up("ArrowRight");
  const closedX = await page.evaluate(scene).then((value) => value.position.x);
  expect(closedX).toBeLessThanOrEqual(2440);
  await page.keyboard.press("f");
  await page.clock.runFor(100);
  expect(await fogAt()).toBe(0);
  await page.keyboard.down("ArrowRight");
  await page.clock.runFor(400);
  await page.keyboard.up("ArrowRight");
  expect((await page.evaluate(scene)).position.x).toBeGreaterThan(2464);
  const checkDepth = async (y: number) => {
    await page.evaluate((value) => {
      (
        window as unknown as {
          __houseTestScene: { position: { x: number; y: number } };
        }
      ).__houseTestScene.position = { x: 1250, y: value };
    }, y);
    await page.clock.runFor(100);
    return page.evaluate(() => {
      const current = (
        window as unknown as {
          __houseTestScene: {
            sprite: { depth: number };
            children: {
              list: Array<{ depth: number; texture?: { key: string } }>;
            };
          };
        }
      ).__houseTestScene;
      const table = current.children.list.find(
        (item) => item.texture?.key === "house-prop-meeting-table",
      );
      const pot = current.children.list.find(
        (item) => item.texture?.key === "house-prop-meeting-pot",
      );
      if (!table || !pot) throw new Error("Missing layered table or pot");
      return {
        child: current.sprite.depth,
        table: table.depth,
        pot: pot.depth,
      };
    });
  };
  const behind = await checkDepth(2500);
  expect(behind.child).toBeLessThan(behind.table);
  expect(behind.pot).toBeGreaterThan(behind.table);
  const inFront = await checkDepth(2750);
  expect(inFront.child).toBeGreaterThan(inFront.pot);
  expect(errors).toEqual([]);
});

test("house tag transfers fairy status after a visible nearby tag", async ({
  page,
}) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.route(
    /\/src\/house-preview-scene\.ts(?:\?|$)|\/assets\/.*\.js(?:\?|$)/,
    async (route) => {
      const response = await route.fetch();
      await route.fulfill({
        response,
        body: (await response.text()).replace(
          "this.drawDoors()",
          "(globalThis.__houseTestScene=this,this.drawDoors())",
        ),
      });
    },
  );
  await page.clock.install();
  await page.goto("/?mode=house");
  await page.clock.runFor(300);
  await expect(page.locator("#game-status")).toHaveText("House exploration");
  await page.evaluate(() => {
    const scene = (
      window as unknown as {
        __houseTestScene: {
          position: { x: number; y: number };
          tagState: {
            participants: Array<{
              id: string;
              position: { x: number; y: number };
            }>;
          };
          nextBotUpdate: number;
        };
      }
    ).__houseTestScene;
    scene.position = { x: 1250, y: 2750 };
    scene.tagState.participants[1].position = { x: 1250, y: 2800 };
    scene.tagState.participants[2].position = { x: 1850, y: 2750 };
    scene.nextBotUpdate = 100;
  });
  await page.clock.runFor(100);
  await page.keyboard.press("Space");
  await page.clock.runFor(100);
  await expect(page.locator("#house-tag-status")).toContainText(
    "child is the fairy",
  );
  expect(
    await page.evaluate(
      () =>
        (
          window as unknown as {
            __houseTestScene: { tagState: { fairyId: string } };
          }
        ).__houseTestScene.tagState.fairyId,
    ),
  ).toBe("bot-1");
  expect(
    await page.evaluate(
      () =>
        (
          window as unknown as {
            __houseTestScene: {
              sprite: { texture: { key: string } };
              castEffect: { commandBuffer: number[] };
            };
          }
        ).__houseTestScene.sprite.texture.key,
    ),
  ).toBe("house-fairy");
  expect(
    await page.evaluate(
      () =>
        (
          window as unknown as {
            __houseTestScene: { castEffect: { commandBuffer: number[] } };
          }
        ).__houseTestScene.castEffect.commandBuffer.length,
    ),
  ).toBeGreaterThan(0);
  await page.evaluate(() => {
    const scene = (
      window as unknown as {
        __houseTestScene: {
          position: { x: number; y: number };
          states: Record<string, { kind: string }>;
          cast: {
            actorId: string;
            from: { x: number; y: number };
            to: { x: number; y: number };
            started: number;
          };
          elapsed: number;
        };
      }
    ).__houseTestScene;
    scene.position = { x: 2400, y: 1800 };
    scene.states.space = { kind: "closed" };
    scene.cast = {
      actorId: "bot-1",
      from: { x: 2550, y: 1800 },
      to: { x: 2560, y: 1800 },
      started: scene.elapsed,
    };
  });
  await page.clock.runFor(100);
  expect(
    await page.evaluate(
      () =>
        (
          window as unknown as {
            __houseTestScene: { castEffect: { commandBuffer: number[] } };
          }
        ).__houseTestScene.castEffect.commandBuffer.length,
    ),
  ).toBe(0);
  expect(errors).toEqual([]);
});

test("walks from the kitchen to the space bedroom and back", async ({
  page,
}) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.route(
    /\/src\/house-preview-scene\.ts(?:\?|$)|\/assets\/.*\.js(?:\?|$)/,
    async (route) => {
      const response = await route.fetch();
      await route.fulfill({
        response,
        body: (await response.text()).replace(
          "this.drawDoors()",
          "(globalThis.__houseTestScene=this,this.drawDoors())",
        ),
      });
    },
  );
  await page.clock.install();
  await page.goto("/?mode=house");
  await page.clock.runFor(300);
  await expect(page.locator("#game-status")).toHaveText("House exploration");
  await page.evaluate(() => {
    const scene = (
      window as unknown as {
        __houseTestScene: {
          position: { x: number; y: number };
          nextBotUpdate: number;
          botWaypoints: Map<string, unknown>;
          tagState: { fairyId: string; tagAvailableAt: number };
        };
      }
    ).__houseTestScene;
    scene.position = { x: 1900, y: 2300 };
    scene.nextBotUpdate = 100000;
    scene.botWaypoints.clear();
    scene.tagState.fairyId = "bot-2";
    scene.tagState.tagAvailableAt = 100000;
  });
  const position = () =>
    page.evaluate(
      () =>
        (
          window as unknown as {
            __houseTestScene: { position: { x: number; y: number } };
          }
        ).__houseTestScene.position,
    );
  const walk = async (key: string, time: number) => {
    await page.keyboard.down(key);
    await page.clock.runFor(time);
    await page.keyboard.up(key);
  };
  await walk("ArrowUp", 2520);
  expect((await position()).y).toBeLessThan(1850);
  await walk("ArrowRight", 3360);
  expect((await position()).x).toBeGreaterThan(2490);
  await walk("ArrowLeft", 3360);
  await walk("ArrowDown", 2520);
  const back = await position();
  expect(back.x).toBeLessThan(1950);
  expect(back.y).toBeGreaterThan(2250);
  expect(errors).toEqual([]);
});

test("house setup selects a child, bot count and restarts safely", async ({
  page,
}) => {
  await page.route(
    /\/src\/house-preview-scene\.ts(?:\?|$)|\/assets\/.*\.js(?:\?|$)/,
    async (route) => {
      const response = await route.fetch();
      await route.fulfill({
        response,
        body: (await response.text()).replace(
          "this.drawDoors()",
          "(globalThis.__houseTestScene=this,this.drawDoors())",
        ),
      });
    },
  );
  await page.goto("/?mode=house");
  await expect(page.locator("#game-status")).toHaveText("House exploration");
  await page.locator("#house-character").focus();
  await page.keyboard.press("End");
  await expect(page.locator("#house-character")).toHaveValue("teal");
  await page.keyboard.press("Tab");
  await page.keyboard.press("End");
  await expect(page.locator("#house-bot-count")).toHaveValue("4");
  await page.keyboard.press("Tab");
  await page.keyboard.press("Space");
  const result = await page.evaluate(() => {
    const scene = (
      window as unknown as {
        __houseTestScene: {
          appearances: string[];
          tagState: { participants: unknown[]; fairyId: string };
        };
      }
    ).__houseTestScene;
    return {
      appearances: scene.appearances,
      count: scene.tagState.participants.length,
      fairy: scene.tagState.fairyId,
    };
  });
  expect(result.count).toBe(5);
  expect(result.appearances[0]).toBe("teal");
  expect(new Set(result.appearances).size).toBe(5);
  expect(result.fairy).toBe("human");
});

test("a child bot moves away from a visible fairy", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.route(
    /\/src\/house-preview-scene\.ts(?:\?|$)|\/assets\/.*\.js(?:\?|$)/,
    async (route) => {
      const response = await route.fetch();
      await route.fulfill({
        response,
        body: (await response.text()).replace(
          "this.drawDoors()",
          "(globalThis.__houseTestScene=this,this.drawDoors())",
        ),
      });
    },
  );
  await page.clock.install();
  await page.goto("/?mode=house");
  await page.clock.runFor(300);
  await expect(page.locator("#game-status")).toHaveText("House exploration");
  await page.evaluate(() => {
    const scene = (
      window as unknown as {
        __houseTestScene: {
          position: { x: number; y: number };
          nextBotUpdate: number;
          botPlanIndex: number;
          botWaypoints: Map<string, unknown>;
          tagState: {
            fairyId: string;
            tagAvailableAt: number;
            participants: Array<{ position: { x: number; y: number } }>;
          };
        };
      }
    ).__houseTestScene;
    scene.position = { x: 1530, y: 2810 };
    scene.tagState.fairyId = "human";
    scene.tagState.tagAvailableAt = 0;
    scene.tagState.participants[1].position = { x: 1400, y: 2810 };
    scene.tagState.participants[2].position = { x: 1800, y: 2800 };
    scene.botWaypoints.clear();
    scene.botWaypoints.set("bot-1", { x: 1500, y: 2810 });
    scene.botPlanIndex = 0;
    scene.nextBotUpdate = 100;
  });
  await page.clock.runFor(100);
  const stopped = await page.evaluate(() => {
    const scene = (
      window as unknown as {
        __houseTestScene: {
          tagState: {
            participants: Array<{ position: { x: number; y: number } }>;
          };
          botWaypoints: Map<string, unknown>;
        };
      }
    ).__houseTestScene;
    return {
      x: scene.tagState.participants[1].position.x,
      hasWaypoint: scene.botWaypoints.has("bot-1"),
    };
  });
  expect(stopped.x).toBe(1400);
  expect(stopped.hasWaypoint).toBe(false);
  await page.evaluate(() => {
    (
      window as unknown as { __houseTestScene: { nextBotUpdate: number } }
    ).__houseTestScene.nextBotUpdate = 0;
  });
  await page.clock.runFor(500);
  const bot = await page.evaluate(
    () =>
      (
        window as unknown as {
          __houseTestScene: {
            tagState: {
              participants: Array<{ position: { x: number; y: number } }>;
            };
          };
        }
      ).__houseTestScene.tagState.participants[1].position,
  );
  expect(Math.hypot(bot.x - 1530, bot.y - 2810)).toBeGreaterThan(130);
  expect(errors).toEqual([]);
});

test("fairy and child sprites retain their correct sizes when roles change", async ({
  page,
}) => {
  await page.route(
    /\/src\/house-preview-scene\.ts(?:\?|$)|\/assets\/.*\.js(?:\?|$)/,
    async (route) => {
      const response = await route.fetch();
      await route.fulfill({
        response,
        body: (await response.text()).replace(
          "this.drawDoors()",
          "(globalThis.__houseTestScene=this,this.drawDoors())",
        ),
      });
    },
  );
  await page.clock.install();
  await page.goto("/?mode=house");
  await page.clock.runFor(300);
  await expect(page.locator("#game-status")).toHaveText("House exploration");
  const scales = () =>
    page.evaluate(() => {
      const scene = (
        window as unknown as {
          __houseTestScene: {
            sprite: { scaleX: number };
            bots: Map<string, { scaleX: number }>;
          };
        }
      ).__houseTestScene;
      return {
        human: scene.sprite.scaleX,
        bot: scene.bots.get("bot-1")?.scaleX,
      };
    });
  const initial = await scales();
  expect(initial.human).toBeCloseTo(100 / 95);
  expect(initial.bot).toBeCloseTo(100 / 113);
  await page.evaluate(() => {
    const scene = (
      window as unknown as {
        __houseTestScene: {
          tagState: { fairyId: string; tagAvailableAt: number };
          nextBotUpdate: number;
        };
      }
    ).__houseTestScene;
    scene.tagState.fairyId = "bot-1";
    scene.tagState.tagAvailableAt = 0;
    scene.nextBotUpdate = 100;
  });
  await page.clock.runFor(100);
  const switched = await scales();
  expect(switched.human).toBeCloseTo(100 / 113);
  expect(switched.bot).toBeCloseTo(100 / 95);
});

test("a bot continues after reaching a waypoint without waiting for the patrol timer", async ({
  page,
}) => {
  await page.route(
    /\/src\/house-preview-scene\.ts(?:\?|$)|\/assets\/.*\.js(?:\?|$)/,
    async (route) => {
      const response = await route.fetch();
      await route.fulfill({
        response,
        body: (await response.text()).replace(
          "this.drawDoors()",
          "(globalThis.__houseTestScene=this,this.drawDoors())",
        ),
      });
    },
  );
  await page.clock.install();
  await page.goto("/?mode=house");
  await page.clock.runFor(300);
  await expect(page.locator("#game-status")).toHaveText("House exploration");
  await page.evaluate(() => {
    const scene = (
      window as unknown as {
        __houseTestScene: {
          nextBotUpdate: number;
          botWaypoints: Map<string, { x: number; y: number }>;
          botsNeedingWaypoint: Set<string>;
          tagState: {
            fairyId: string;
            tagAvailableAt: number;
            participants: Array<{ position: { x: number; y: number } }>;
          };
        };
      }
    ).__houseTestScene;
    scene.tagState.fairyId = "bot-2";
    scene.tagState.tagAvailableAt = 100;
    scene.tagState.participants[1].position = { x: 1400, y: 2810 };
    scene.nextBotUpdate = 100;
    scene.botWaypoints.clear();
    scene.botsNeedingWaypoint.clear();
    scene.botWaypoints.set("bot-1", { x: 1390, y: 2810 });
  });
  await page.clock.runFor(500);
  const bot = await page.evaluate(
    () =>
      (
        window as unknown as {
          __houseTestScene: {
            tagState: {
              participants: Array<{ position: { x: number; y: number } }>;
            };
          };
        }
      ).__houseTestScene.tagState.participants[1].position,
  );
  expect(Math.hypot(bot.x - 1390, bot.y - 2810)).toBeGreaterThan(5);
});

test("pressing right near the kitchen doorway edge slides through the opening", async ({
  page,
}) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.route(
    /\/src\/house-preview-scene\.ts(?:\?|$)|\/assets\/.*\.js(?:\?|$)/,
    async (route) => {
      const response = await route.fetch();
      await route.fulfill({
        response,
        body: (await response.text()).replace(
          "this.drawDoors()",
          "(globalThis.__houseTestScene=this,this.drawDoors())",
        ),
      });
    },
  );
  await page.clock.install();
  await page.goto("/?mode=house");
  await page.clock.runFor(300);
  await expect(page.locator("#game-status")).toHaveText("House exploration");
  await page.evaluate(() => {
    const scene = (
      window as unknown as {
        __houseTestScene: {
          position: { x: number; y: number };
          nextBotUpdate: number;
          botWaypoints: Map<string, unknown>;
          tagState: { fairyId: string; tagAvailableAt: number };
        };
      }
    ).__houseTestScene;
    scene.position = { x: 1960, y: 2810 };
    scene.nextBotUpdate = 100000;
    scene.botWaypoints.clear();
    scene.tagState.fairyId = "bot-2";
    scene.tagState.tagAvailableAt = 100000;
  });
  await page.keyboard.down("ArrowRight");
  await page.clock.runFor(500);
  await page.keyboard.up("ArrowRight");
  const position = await page.evaluate(
    () =>
      (
        window as unknown as {
          __houseTestScene: { position: { x: number; y: number } };
        }
      ).__houseTestScene.position,
  );
  expect(position.x).toBeGreaterThan(1984);
  expect(position.y).toBeLessThanOrEqual(2800);
  expect(errors).toEqual([]);
});
