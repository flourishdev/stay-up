import { expect, test } from "@playwright/test";

test.describe("the main game entry", () => {
  for (const path of [
    "/",
    "/?mode=tag",
    "/?mode=house",
    "/?sprite=original",
    "/walk-preview.html",
  ]) {
    test(`opens private rooms at ${path}`, async ({ page }) => {
      const errors: string[] = [];
      page.on("pageerror", (error) => errors.push(error.message));
      await page.goto(path);
      await expect(
        page.getByRole("button", { name: "Create room" }),
      ).toBeVisible();
      await expect(page.getByLabel("Room code")).toBeVisible();
      await expect(
        page.getByRole("link", { name: /offline playground/i }),
      ).toHaveCount(0);
      await expect(page.getByText("Experimental walk preview")).toHaveCount(0);
      expect(errors).toEqual([]);
    });
  }
});

test("creates a room from the main page and joins through its invitation", async ({
  page,
  browser,
}) => {
  const guest = await browser.newPage();
  try {
    await page.goto("/");
    await page.getByRole("button", { name: "Create room" }).click();
    await expect(page.getByRole("status")).toHaveText("You are the host.");
    await guest.goto(page.url());
    await expect(guest.getByRole("status")).toHaveText("Connected");
  } finally {
    await guest.close();
  }
});
