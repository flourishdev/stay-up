import { expect, test, type Page } from "@playwright/test";
import { unpack } from "msgpackr";
import type { View } from "../../packages/shared/room";

// Retain application views only; do not capture credential-bearing frames.
function capture(page: Page): View[] {
  const views: View[] = [];
  page.on("websocket", (socket) =>
    socket.on("framereceived", ({ payload }) => {
      if (
        typeof payload !== "string" &&
        payload[0] === 13 &&
        payload[1] === 164 &&
        payload.toString("ascii", 2, 6) === "view"
      )
        views.push(unpack(payload.subarray(6)));
    }),
  );
  return views;
}

test("only one simultaneous join replaces the last bot at capacity", async ({
  page: host,
  browser,
}) => {
  test.setTimeout(60000);
  const pages: Page[] = [];
  const hostViews = capture(host);
  const humans: { page: Page; views: View[] }[] = [
    { page: host, views: hostViews },
  ];
  try {
    await host.goto("/?mode=rooms");
    await host.getByText("Create room").click();
    await expect(host.getByRole("status")).toHaveText("You are the host.");
    const invitation = host.url();
    for (let index = 0; index < 6; index++) {
      const page = await browser.newPage();
      pages.push(page);
      const views = capture(page);
      humans.push({ page, views });
      await page.goto(invitation);
      await expect(page.getByRole("status")).toHaveText("Connected");
    }
    await host.getByLabel("Bots").selectOption("1");
    await expect.poll(() => hostViews.at(-1)?.bots).toBe(1);

    const candidates = await Promise.all(
      Array.from({ length: 2 }, async () => {
        const page = await browser.newPage();
        pages.push(page);
        return { page, views: capture(page) };
      }),
    );
    await Promise.all(candidates.map(({ page }) => page.goto(invitation)));
    await expect
      .poll(async () =>
        Promise.all(
          candidates.map(({ page }) => page.getByRole("status").innerText()),
        ),
      )
      .toEqual(
        expect.arrayContaining([
          "Connected",
          expect.stringContaining("Could not enter"),
        ]),
      );
    const statuses = await Promise.all(
      candidates.map(({ page }) => page.getByRole("status").innerText()),
    );
    const accepted = candidates[statuses.indexOf("Connected")];
    humans.push(accepted);
    await expect.poll(() => hostViews.at(-1)?.bots).toBe(0);
    await expect.poll(() => accepted.views.length).toBeGreaterThan(0);

    const identities = humans.map(({ views }) => views.at(-1)!.self);
    const appearances = humans.map(({ views }) => {
      const view = views.at(-1)!;
      return view.players.find((player) => player.id === view.self)!.appearance;
    });
    expect(new Set(identities).size).toBe(8);
    expect(new Set(appearances).size).toBe(8);
  } finally {
    await Promise.all(pages.map((page) => page.close()));
  }
});
