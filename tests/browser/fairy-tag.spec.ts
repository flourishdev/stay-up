import { expect, test } from "@playwright/test";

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
