import { expect, test } from "@playwright/test";

test("starts Phaser without uncaught browser errors", async ({ page }) => {
  const pageErrors: string[] = [];
  page.on("pageerror", (error) => pageErrors.push(error.message));

  await page.goto("/");

  const status = page.getByRole("status");
  await expect(status).toBeVisible();
  await expect(status).toHaveText("Ready");
  await expect(page.locator("#game canvas")).toBeVisible();
  expect(pageErrors).toEqual([]);
});
