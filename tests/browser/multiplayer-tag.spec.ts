import { test, expect, type Page } from "@playwright/test";
import { unpack } from "msgpackr";
import type { View } from "../../packages/shared/room";

// Observe only application views, not credential-bearing connection frames.
function capture(page: Page) {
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

test("host starts tag and players see a server-authorized fairy transfer", async ({
  page,
  browser,
}) => {
  const guest = await browser.newPage();
  const hostViews = capture(page);
  const guestViews = capture(guest);
  try {
    await page.goto("/?mode=rooms");
    await page.getByRole("button", { name: "Create room" }).click();
    await expect(page.getByRole("status")).toHaveText("You are the host.");
    await guest.goto(page.url());
    await expect(guest.getByRole("status")).toHaveText("Connected");
    await expect(
      guest.getByRole("button", { name: "Start fairy tag" }),
    ).toBeHidden();
    await page.getByRole("button", { name: "Start fairy tag" }).click();
    await expect(page.locator("#tag-status")).toContainText(
      "You are the fairy",
    );
    await expect(guest.locator("#tag-status")).toContainText("Stay up");
    await page.locator("#tag-status").evaluate((element) => {
      element.setAttribute("data-mutations", "0");
      new MutationObserver(() => {
        const count = Number(element.getAttribute("data-mutations"));
        element.setAttribute("data-mutations", String(count + 1));
      }).observe(element, {
        childList: true,
        characterData: true,
        subtree: true,
      });
    });
    const initialTick = hostViews.at(-1)!.tick;
    await expect
      .poll(() => hostViews.at(-1)?.tick)
      .toBeGreaterThan(initialTick + 12);
    await expect(page.locator("#tag-status")).toHaveAttribute(
      "data-mutations",
      "0",
    );
    const hostId = hostViews.at(-1)!.self;
    const guestId = guestViews.at(-1)!.self;
    await page.keyboard.down("ArrowRight");
    await expect
      .poll(() => {
        const players = hostViews.at(-1)?.players ?? [];
        const host = players.find((p) => p.id === hostId);
        const other = players.find((p) => p.id === guestId);
        return host && other
          ? Math.hypot(
              host.position.x - other.position.x,
              host.position.y - other.position.y,
            )
          : Infinity;
      })
      .toBeLessThan(45);
    await page.keyboard.up("ArrowRight");
    await page.keyboard.press("Space");
    await expect(guest.locator("#tag-status")).toContainText("resting");
    await expect
      .poll(
        () => hostViews.at(-1)?.players.find((p) => p.id === guestId)?.fairy,
      )
      .toBe(true);
    await expect
      .poll(
        () => guestViews.at(-1)?.players.find((p) => p.id === hostId)?.fairy,
      )
      .toBe(false);
    await expect(guest.locator("#tag-status")).toContainText(
      "You are the fairy",
      {
        timeout: 5000,
      },
    );
    await page.getByRole("button", { name: "Return to free play" }).click();
    await expect(guest.locator("#tag-status")).toHaveText("Free play.");
  } finally {
    await guest.close();
  }
});
